export interface SurveyQuestion {
  id: number;
  key:
    | 'q1_touristPricePerception'
    | 'q2_priceCheckMethod'
    | 'q3_halalAvailability'
    | 'q4_lastUncheckedMoment'
    | 'q5_menuPhotoWillingness';
  title: string;
  subtitle?: string;
  options: string[];
}

export interface SurveyAnswers {
  q1_touristPricePerception: string;
  q2_priceCheckMethod: string;
  q3_halalAvailability: string;
  q4_lastUncheckedMoment: string;
  q5_menuPhotoWillingness: string;
}

export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 1,
    key: 'q1_touristPricePerception',
    title: 'When you paid for food in a tourist area like Myeongdong, how did the price seem?',
    subtitle: 'Think about typical street food, casual dining, or drinks in high-tourist zones.',
    options: [
      'Much higher than expected',
      'Slightly higher',
      'About as expected',
      "Haven't bought food there",
    ],
  },
  {
    id: 2,
    key: 'q2_priceCheckMethod',
    title: 'How do you usually check whether a price is normal?',
    subtitle: 'Select your primary or most frequent verification behavior while traveling.',
    options: [
      'Compare nearby shops',
      'Search online',
      'Ask a friend',
      "I don't check",
    ],
  },
  {
    id: 3,
    key: 'q3_halalAvailability',
    title: 'Do you eat halal food? If yes, how hard is it to find verified options?',
    subtitle: 'Halal dining includes certified meat, pork-free, and alcohol-free preparations.',
    options: [
      "I don't eat halal",
      'Easy',
      'Somewhat hard',
      'Very hard',
    ],
  },
  {
    id: 4,
    key: 'q4_lastUncheckedMoment',
    title: "When did you last want to check a price or ingredient but couldn't?",
    subtitle: 'For instance, when reading a foreign menu or ordering without clear signage.',
    options: [
      'This week',
      'This month',
      'Longer ago',
      'Never',
    ],
  },
  {
    id: 5,
    key: 'q5_menuPhotoWillingness',
    title: 'Before eating or buying, would you photograph a menu to check it?',
    subtitle: 'Using a smartphone camera for instant optical AI verification or translation.',
    options: [
      'Yes, price',
      'Yes, ingredients',
      'Yes, both',
      'No',
    ],
  },
];

export interface StoredResponse {
  _id: string;
  participantName: string;
  answers: SurveyAnswers;
  submittedAt: string | Date;
}

export interface QuestionBreakdownItem {
  questionNumber: number;
  questionKey: string;
  title: string;
  options: { label: string; count: number; percentage: number }[];
  totalAnswered: number;
}

export interface AnalyticsData {
  totalResponses: number;
  connectedToMongo: boolean;
  recentResponses: StoredResponse[];
  breakdowns: QuestionBreakdownItem[];
  keyHighlights: {
    halalNeedRatio: number;
    pricePerceptionHighRatio: number;
    menuPhotoWillingnessRatio: number;
  };
}
