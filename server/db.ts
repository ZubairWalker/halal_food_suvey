import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import os from 'os';
import path from 'path';

dotenv.config();

export interface SurveyResponseInput {
  participantName: string;
  answers: {
    q1_touristPricePerception: string;
    q2_priceCheckMethod: string;
    q3_halalAvailability: string;
    q4_lastUncheckedMoment: string;
    q5_menuPhotoWillingness: string;
  };
  submittedAt?: Date;
}

export interface StoredSurveyResponse extends SurveyResponseInput {
  _id: string;
  submittedAt: Date;
}

const SurveyResponseSchema = new mongoose.Schema({
  participantName: {
    type: String,
    required: [true, 'Participant name is required'],
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  answers: {
    q1_touristPricePerception: { type: String, required: true },
    q2_priceCheckMethod: { type: String, required: true },
    q3_halalAvailability: { type: String, required: true },
    q4_lastUncheckedMoment: { type: String, required: true },
    q5_menuPhotoWillingness: { type: String, required: true },
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
});

export const SurveyResponseModel =
  mongoose.models.SurveyResponse ||
  mongoose.model('SurveyResponse', SurveyResponseSchema);

const isServerless = Boolean(
  process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME
);

const LOCAL_BACKUP_FILE = path.resolve(
  isServerless ? os.tmpdir() : process.cwd(),
  '.survey_fallback_data.json'
);

// Pending fallback store used only when MongoDB is unavailable
let pendingStore: StoredSurveyResponse[] = [];

try {
  if (fs.existsSync(LOCAL_BACKUP_FILE)) {
    const raw = fs.readFileSync(LOCAL_BACKUP_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      pendingStore = parsed;
    }
  }
} catch (e) {
  console.warn('Could not read fallback store:', e);
}

function persistLocalBackup() {
  try {
    if (pendingStore.length === 0) {
      if (fs.existsSync(LOCAL_BACKUP_FILE)) {
        fs.unlinkSync(LOCAL_BACKUP_FILE);
      }
      return;
    }
    fs.writeFileSync(LOCAL_BACKUP_FILE, JSON.stringify(pendingStore, null, 2), 'utf-8');
  } catch (e) {
    console.warn('Could not write fallback store:', e);
  }
}

let connectPromise: Promise<boolean> | null = null;
let hasWarnedMissingUri = false;

export async function connectToDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    if (!hasWarnedMissingUri) {
      hasWarnedMissingUri = true;
      console.warn(
        'MONGODB_URI is not configured. Running in local fallback mode (data will not persist across serverless invocations or restarts).'
      );
    }
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    try {
      console.log('Connecting to MongoDB Atlas...');
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      });
      console.log('Successfully connected to MongoDB Atlas');
      await syncPendingToMongo();
      return true;
    } catch (error) {
      console.warn(
        'MongoDB Atlas connection deferred/unavailable. Operating in fallback mode:',
        (error as Error).message
      );
      return false;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

async function syncPendingToMongo() {
  if (mongoose.connection.readyState !== 1 || pendingStore.length === 0) return;

  try {
    const ids = pendingStore.map((r) => r._id);
    const existingDocs = await SurveyResponseModel.find({ _id: { $in: ids } })
      .select('_id')
      .lean();
    const existingIds = new Set(existingDocs.map((d) => String(d._id)));

    const unsynced = pendingStore.filter((r) => !existingIds.has(String(r._id)));
    if (unsynced.length > 0) {
      await SurveyResponseModel.insertMany(unsynced, { ordered: false });
      console.log(`Synced ${unsynced.length} pending fallback record(s) to MongoDB`);
    }

    pendingStore = [];
    persistLocalBackup();
  } catch (err) {
    console.warn('Sync pending to mongo error:', err);
  }
}

export async function saveSurveyResponse(data: SurveyResponseInput): Promise<StoredSurveyResponse> {
  if (mongoose.connection.readyState !== 1 && process.env.MONGODB_URI?.trim()) {
    await connectToDatabase();
  }

  const newRecord: StoredSurveyResponse = {
    _id: new mongoose.Types.ObjectId().toString(),
    participantName: data.participantName.trim(),
    answers: {
      q1_touristPricePerception: data.answers.q1_touristPricePerception,
      q2_priceCheckMethod: data.answers.q2_priceCheckMethod,
      q3_halalAvailability: data.answers.q3_halalAvailability,
      q4_lastUncheckedMoment: data.answers.q4_lastUncheckedMoment,
      q5_menuPhotoWillingness: data.answers.q5_menuPhotoWillingness,
    },
    submittedAt: data.submittedAt || new Date(),
  };

  if (mongoose.connection.readyState === 1) {
    try {
      const doc = new SurveyResponseModel(newRecord);
      await doc.save();
      return doc.toObject() as unknown as StoredSurveyResponse;
    } catch (err) {
      console.warn('Failed to save directly to MongoDB, queuing in local fallback:', err);
    }
  }

  pendingStore.unshift(newRecord);
  persistLocalBackup();
  return newRecord;
}

export async function getAllResponses(): Promise<StoredSurveyResponse[]> {
  if (mongoose.connection.readyState !== 1 && process.env.MONGODB_URI?.trim()) {
    await connectToDatabase();
  }

  if (mongoose.connection.readyState === 1) {
    try {
      if (pendingStore.length > 0) {
        await syncPendingToMongo();
      }
      const docs = await SurveyResponseModel.find().sort({ submittedAt: -1 }).lean();
      return docs as unknown as StoredSurveyResponse[];
    } catch (err) {
      console.warn('Failed to fetch from MongoDB, returning local fallback:', err);
    }
  }

  return pendingStore;
}

export async function resetAllResponses(): Promise<{ deletedCount: number }> {
  if (mongoose.connection.readyState !== 1 && process.env.MONGODB_URI?.trim()) {
    await connectToDatabase();
  }

  let mongoCount = 0;
  if (mongoose.connection.readyState === 1) {
    const res = await SurveyResponseModel.deleteMany({});
    mongoCount = res.deletedCount || 0;
  }

  const pendingCount = pendingStore.length;
  pendingStore = [];
  persistLocalBackup();

  return { deletedCount: mongoCount + pendingCount };
}

export interface QuestionBreakdown {
  questionNumber: number;
  questionKey: string;
  title: string;
  options: { label: string; count: number; percentage: number }[];
  totalAnswered: number;
}

export interface SurveyAnalytics {
  totalResponses: number;
  connectedToMongo: boolean;
  recentResponses: StoredSurveyResponse[];
  breakdowns: QuestionBreakdown[];
  keyHighlights: {
    halalNeedRatio: number;
    pricePerceptionHighRatio: number;
    menuPhotoWillingnessRatio: number;
  };
}

export const QUESTION_DEFINITIONS = [
  {
    number: 1,
    key: 'q1_touristPricePerception' as const,
    title: 'When you paid for food in a tourist area like Myeongdong, how did the price seem?',
    options: [
      'Much higher than expected',
      'Slightly higher',
      'About as expected',
      "Haven't bought food there",
    ],
  },
  {
    number: 2,
    key: 'q2_priceCheckMethod' as const,
    title: 'How do you usually check whether a price is normal?',
    options: [
      'Compare nearby shops',
      'Search online',
      'Ask a friend',
      "I don't check",
    ],
  },
  {
    number: 3,
    key: 'q3_halalAvailability' as const,
    title: 'Do you eat halal food? If yes, how hard is it to find verified options?',
    options: [
      "I don't eat halal",
      'Easy',
      'Somewhat hard',
      'Very hard',
    ],
  },
  {
    number: 4,
    key: 'q4_lastUncheckedMoment' as const,
    title: "When did you last want to check a price or ingredient but couldn't?",
    options: [
      'This week',
      'This month',
      'Longer ago',
      'Never',
    ],
  },
  {
    number: 5,
    key: 'q5_menuPhotoWillingness' as const,
    title: 'Before eating or buying, would you photograph a menu to check it?',
    options: [
      'Yes, price',
      'Yes, ingredients',
      'Yes, both',
      'No',
    ],
  },
];

export async function getSurveyAnalytics(includeRecent = false): Promise<SurveyAnalytics> {
  const responses = await getAllResponses();
  const total = responses.length;

  const breakdowns: QuestionBreakdown[] = QUESTION_DEFINITIONS.map((def) => {
    const counts: Record<string, number> = {};
    def.options.forEach((opt) => (counts[opt] = 0));

    responses.forEach((res) => {
      const ans = res.answers?.[def.key];
      if (ans) {
        counts[ans] = (counts[ans] || 0) + 1;
      }
    });

    const options = def.options.map((opt) => ({
      label: opt,
      count: counts[opt] || 0,
      percentage: total > 0 ? Math.round(((counts[opt] || 0) / total) * 100) : 0,
    }));

    return {
      questionNumber: def.number,
      questionKey: def.key,
      title: def.title,
      options,
      totalAnswered: total,
    };
  });

  const halalNeedCount = responses.filter(
    (r) =>
      r.answers?.q3_halalAvailability &&
      r.answers.q3_halalAvailability !== "I don't eat halal"
  ).length;

  const highPriceCount = responses.filter(
    (r) =>
      r.answers?.q1_touristPricePerception === 'Much higher than expected' ||
      r.answers?.q1_touristPricePerception === 'Slightly higher'
  ).length;

  const photoWillingCount = responses.filter(
    (r) =>
      r.answers?.q5_menuPhotoWillingness &&
      r.answers.q5_menuPhotoWillingness !== 'No'
  ).length;

  return {
    totalResponses: total,
    connectedToMongo: mongoose.connection.readyState === 1,
    recentResponses: includeRecent ? responses.slice(0, 10) : [],
    breakdowns,
    keyHighlights: {
      halalNeedRatio: total > 0 ? Math.round((halalNeedCount / total) * 100) : 0,
      pricePerceptionHighRatio: total > 0 ? Math.round((highPriceCount / total) * 100) : 0,
      menuPhotoWillingnessRatio: total > 0 ? Math.round((photoWillingCount / total) * 100) : 0,
    },
  };
}
