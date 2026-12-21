export const axisIds = ['prova', 'perfil', 'projeto'] as const;

export type AxisId = (typeof axisIds)[number];

export type AxisTone = 'teal' | 'violet' | 'brasa';

export interface ScorePart {
  key: string;
  points: number;
}

export interface PracticeLink {
  key: string;
  to: '/' | '/simulado' | '/redacao' | '/perfil' | '/projeto';
}

export interface Axis {
  id: AxisId;
  tone: AxisTone;
  facts: string[];
  score: ScorePart[];
  practice: PracticeLink[];
}

export const axes: Axis[] = [
  {
    id: 'prova',
    tone: 'teal',
    facts: ['blocks', 'discard', 'adaptive', 'time'],
    score: [
      { key: 'block1', points: 7 },
      { key: 'block2', points: 5 },
      { key: 'block3', points: 5 },
      { key: 'block4', points: 3 },
    ],
    practice: [
      { key: 'trail', to: '/' },
      { key: 'simulado', to: '/simulado' },
    ],
  },
  {
    id: 'perfil',
    tone: 'violet',
    facts: ['essays', 'essayScore', 'activities', 'sintonia'],
    score: [
      { key: 'essay1', points: 40 },
      { key: 'essay2', points: 40 },
      { key: 'activities', points: 20 },
    ],
    practice: [
      { key: 'writing', to: '/redacao' },
      { key: 'profile', to: '/perfil' },
    ],
  },
  {
    id: 'projeto',
    tone: 'brasa',
    facts: ['group', 'listen', 'question', 'include'],
    score: [
      { key: 'collaboration', points: 40 },
      { key: 'communication', points: 30 },
      { key: 'critical', points: 30 },
    ],
    practice: [{ key: 'lab', to: '/projeto' }],
  },
];
