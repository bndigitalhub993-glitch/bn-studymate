export const APP_CONFIG = {
  name: 'BN StudyMate',
  shortName: 'BN StudyMate',
  brandOwner: 'BN Digital Hub',
  brandAttribution: 'by BN Digital Hub',
  tagline: 'Plan smarter. Study consistently. Achieve more.',
  dashboardWelcome: 'Welcome to BN StudyMate',
  dashboardSubtitle: 'Your academic journey, organized and accountable.',
  supportEmail: 'bndigitalhub993@gmail.com',
  bootstrapAdminEmail: 'bndigitalhub993@gmail.com',
  currencySymbol: '₦',
  pricing: {
    free: {
      name: 'Free Plan',
      audience: 'For getting started with daily discipline',
      priceMonthly: 0,
      aiDailyLimit: 12,
      partnerLimit: 2,
      features: [
        'Academic profile (JAMB or University mode)',
        'Personalized study timetable & daily goals',
        'Daily accountability check-ins & recovery planner',
        'Pomodoro & custom focus timer with history',
        'Up to 2 active accountability partners',
        '12 AI Study Assistant requests per day',
        'Standard CBT practice & GPA calculator',
      ],
    },
    premium: {
      name: 'Premium Plan',
      audience: 'For intensive exam & honors preparation',
      priceMonthly: 2500,
      priceQuarterly: 6500,
      priceAnnual: 22000,
      aiDailyLimit: 100,
      partnerLimit: 10,
      features: [
        'Everything in the Free Plan',
        '100 AI Study Assistant requests per day',
        'Advanced timetable generation with exam pacing',
        'Deep CBT weak-topic analytics & mock comparisons',
        'Up to 10 active accountability partners',
        'Priority study group challenge analytics',
        'Expanded digital library uploads & notes',
      ],
    },
  },
} as const;

export const NIGERIAN_UNIVERSITIES = [
  'University of Lagos (UNILAG)',
  'University of Ibadan (UI)',
  'Obafemi Awolowo University (OAU)',
  'University of Nigeria, Nsukka (UNN)',
  'Ahmadu Bello University (ABU)',
  'University of Benin (UNIBEN)',
  'University of Ilorin (UNILORIN)',
  'Covenant University',
  'Lagos State University (LASU)',
  'Federal University of Technology, Akure (FUTA)',
  'Federal University of Technology, Owerri (FUTO)',
  'Bayero University Kano (BUK)',
  'University of Port Harcourt (UNIPORT)',
  'Nnamdi Azikiwe University (UNIZIK)',
  'Babcock University',
  'University of Abuja (UNIABUJA)',
  'Other Nigerian / International Institution',
] as const;

export const JAMB_SUBJECTS = [
  'Use of English',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Literature in English',
  'Government',
  'Economics',
  'CRS',
  'IRS',
  'Commerce',
  'Accounting',
  'Geography',
  'Agricultural Science',
  'History',
] as const;

export const ACADEMIC_LEVELS = ['100 Level', '200 Level', '300 Level', '400 Level', '500 Level', '600 Level', 'Postgraduate'] as const;

export interface GradingScaleOption {
  id: string;
  label: string;
  maxScale: number;
  grades: Array<{ letter: string; minScore: number; points: number }>;
}

export const GRADING_SCALES: GradingScaleOption[] = [
  {
    id: 'ng-5',
    label: '5.0 Scale (Standard Nigerian Universities)',
    maxScale: 5.0,
    grades: [
      { letter: 'A', minScore: 70, points: 5 },
      { letter: 'B', minScore: 60, points: 4 },
      { letter: 'C', minScore: 50, points: 3 },
      { letter: 'D', minScore: 45, points: 2 },
      { letter: 'E', minScore: 40, points: 1 },
      { letter: 'F', minScore: 0, points: 0 },
    ],
  },
  {
    id: 'ng-4',
    label: '4.0 Scale (UI / Polytechnics / International)',
    maxScale: 4.0,
    grades: [
      { letter: 'A', minScore: 70, points: 4 },
      { letter: 'B', minScore: 60, points: 3 },
      { letter: 'C', minScore: 50, points: 2 },
      { letter: 'D', minScore: 45, points: 1 },
      { letter: 'F', minScore: 0, points: 0 },
    ],
  },
  {
    id: 'ng-7',
    label: '7.0 Scale (Legacy UI Scale)',
    maxScale: 7.0,
    grades: [
      { letter: 'A', minScore: 70, points: 7 },
      { letter: 'B+', minScore: 65, points: 6 },
      { letter: 'B', minScore: 60, points: 5 },
      { letter: 'C+', minScore: 55, points: 4 },
      { letter: 'C', minScore: 50, points: 3 },
      { letter: 'D', minScore: 45, points: 2 },
      { letter: 'E', minScore: 40, points: 1 },
      { letter: 'F', minScore: 0, points: 0 },
    ],
  },
];

export const HERO_IMAGES = {
  heroStudy: '/src/assets/images/hero_student_study_1798349599891.jpg',
  authLibrary: '/src/assets/images/auth_library_scene_1798349599927.jpg',
  jambBanner: '/src/assets/images/jamb_prep_banner_1798349599606.jpg',
  studyGroup: '/src/assets/images/community_study_group_1798349600496.jpg',
} as const;
