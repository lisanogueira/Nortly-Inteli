export type Competency = 'colaboracao' | 'comunicacao' | 'pensamento-critico';

export type GroupRole = 'facilitador' | 'guardiao-do-tempo' | 'relator' | 'questionador' | 'solo';

export interface Challenge {
  id: string;
  title: string;
  theme: string;
  context: string;
  task: string;
  constraints: string[];
  deliverable: string;
}

export interface Indicator {
  id: string;
  competency: Competency;
  text: string;
  soloText: string;
}

export interface Catalog {
  challenges: Challenge[];
  indicators: Indicator[];
}

export interface CompetencyScore {
  competency: Competency;
  points: number;
  max: number;
}

export interface Assessment {
  competencies: CompetencyScore[];
  total: number;
  focus: string[];
}

export interface Session {
  id: string;
  challengeId: string;
  challengeTitle: string;
  role: GroupRole;
  reflection: string;
  createdAt: string;
  assessment: Assessment;
}

export interface SessionInput {
  challengeId: string;
  role: GroupRole;
  ratings: Record<string, number>;
  reflection: string;
}
