export type TaskStatus = 'done' | 'current' | 'locked';

export interface QuizOption {
  id: string;
  label: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
}

export interface TaskDetail {
  id: string;
  title: string;
  topic: string;
  careerName: string;
  position: number;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorName: string | null;
  status: TaskStatus;
  passingScore: number;
  questions: QuizQuestion[];
}

export interface QuizAnswer {
  questionId: string;
  optionId: string;
}

export interface AnswerCheck {
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

export interface QuizResult {
  passed: boolean;
  correctCount: number;
  total: number;
  passingScore: number;
  xpEarned: number;
  bonusXp: number;
  streakCounted: boolean;
  streakDays: number;
  newLevel: number | null;
  nextTaskId: string | null;
  trailCompleted: boolean;
  alreadyCompleted: boolean;
}
