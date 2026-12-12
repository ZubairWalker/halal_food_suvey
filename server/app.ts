import crypto from 'crypto';
import express, { Express, NextFunction, Request, Response } from 'express';
import {
  saveSurveyResponse,
  getSurveyAnalytics,
  getAllResponses,
  resetAllResponses,
  QUESTION_DEFINITIONS,
  SurveyResponseInput,
} from './db.ts';

function getAdminKey(): string {
  return process.env.ADMIN_KEY?.trim() || '';
}

function isValidAdminKey(provided: string | undefined): boolean {
  const configured = getAdminKey();
  if (!configured || !provided) return false;

  const a = Buffer.from(configured, 'utf8');
  const b = Buffer.from(provided.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractAdminKey(req: Request): string | undefined {
  const headerKey = req.headers['x-admin-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) {
    return headerKey;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  if (typeof req.body?.adminKey === 'string') {
    return req.body.adminKey;
  }
  return undefined;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!getAdminKey()) {
    return res.status(503).json({
      error: 'Admin access is disabled because ADMIN_KEY is not configured on the server.',
    });
  }

  if (!isValidAdminKey(extractAdminKey(req))) {
    return res.status(403).json({
      error: 'Unauthorized. Valid admin key required.',
    });
  }

  next();
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  const router = express.Router();

  router.get('/health', async (_req: Request, res: Response) => {
    const analytics = await getSurveyAnalytics(false);
    res.json({
      status: 'ok',
      connectedToMongo: analytics.connectedToMongo,
      totalResponses: analytics.totalResponses,
      adminConfigured: Boolean(getAdminKey()),
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/admin/verify', (req: Request, res: Response) => {
    if (!getAdminKey()) {
      return res.status(503).json({
        error: 'Admin access is disabled because ADMIN_KEY is not configured on the server.',
      });
    }

    if (!isValidAdminKey(extractAdminKey(req))) {
      return res.status(401).json({
        error: 'Invalid admin key.',
      });
    }

    return res.json({ authenticated: true });
  });

  router.post('/survey/submit', async (req: Request, res: Response) => {
    try {
      const { participantName, answers } = req.body as SurveyResponseInput;

      if (
        !participantName ||
        typeof participantName !== 'string' ||
        participantName.trim().length < 2 ||
        participantName.trim().length > 100
      ) {
        return res.status(400).json({
          error: 'Participant name must be between 2 and 100 characters.',
        });
      }

      if (!answers || typeof answers !== 'object') {
        return res.status(400).json({
          error: 'Survey answers payload is required.',
        });
      }

      for (const def of QUESTION_DEFINITIONS) {
        const val = answers[def.key];
        if (typeof val !== 'string' || !def.options.includes(val)) {
          return res.status(400).json({
            error: `Invalid or missing response for question ${def.key}`,
          });
        }
      }

      const saved = await saveSurveyResponse({
        participantName: participantName.trim(),
        answers: {
          q1_touristPricePerception: answers.q1_touristPricePerception,
          q2_priceCheckMethod: answers.q2_priceCheckMethod,
          q3_halalAvailability: answers.q3_halalAvailability,
          q4_lastUncheckedMoment: answers.q4_lastUncheckedMoment,
          q5_menuPhotoWillingness: answers.q5_menuPhotoWillingness,
        },
      });

      return res.status(201).json({
        success: true,
        message: 'Survey response saved successfully.',
        data: saved,
      });
    } catch (error) {
      console.error('Error submitting survey:', error);
      return res.status(500).json({
        error: 'Failed to process survey response.',
      });
    }
  });

  router.get('/survey/stats', async (req: Request, res: Response) => {
    try {
      const includeRecent = isValidAdminKey(extractAdminKey(req));
      const stats = await getSurveyAnalytics(includeRecent);
      res.json(stats);
    } catch (error) {
      console.error('Error getting survey stats:', error);
      res.status(500).json({ error: 'Failed to load survey statistics.' });
    }
  });

  router.get('/survey/responses', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const responses = await getAllResponses();
      res.json(responses);
    } catch (error) {
      console.error('Error getting raw survey responses:', error);
      res.status(500).json({ error: 'Failed to load responses.' });
    }
  });

  router.get('/survey/export.csv', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const responses = await getAllResponses();
      const headers = [
        'ID',
        'Submitted At',
        'Participant Name',
        'Q1 Price Perception',
        'Q2 Price Check Method',
        'Q3 Halal Availability',
        'Q4 Last Unchecked Moment',
        'Q5 Menu Photo Willingness',
      ];

      const rows = responses.map((r) => [
        escapeCsvCell(r._id || ''),
        escapeCsvCell(new Date(r.submittedAt).toISOString()),
        escapeCsvCell(r.participantName || ''),
        escapeCsvCell(r.answers?.q1_touristPricePerception || ''),
        escapeCsvCell(r.answers?.q2_priceCheckMethod || ''),
        escapeCsvCell(r.answers?.q3_halalAvailability || ''),
        escapeCsvCell(r.answers?.q4_lastUncheckedMoment || ''),
        escapeCsvCell(r.answers?.q5_menuPhotoWillingness || ''),
      ]);

      const csvContent =
        [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n') + '\r\n';

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="halal_survey_responses.csv"');
      res.send(csvContent);
    } catch (error) {
      console.error('Error exporting survey CSV:', error);
      res.status(500).send('Error generating CSV export.');
    }
  });

  router.post('/admin/reset', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const result = await resetAllResponses();
      console.log(`Admin reset all survey responses (${result.deletedCount} items cleared).`);

      return res.json({
        success: true,
        message: 'All survey responses have been reset.',
        deletedCount: result.deletedCount,
      });
    } catch (error) {
      console.error('Error resetting survey data:', error);
      return res.status(500).json({ error: 'Failed to reset survey data.' });
    }
  });

  // Mount on both /api (local & Netlify redirect preserving path) and /.netlify/functions/api
  app.use(['/api', '/.netlify/functions/api'], router);

  app.use(['/api', '/.netlify/functions/api'], (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}
