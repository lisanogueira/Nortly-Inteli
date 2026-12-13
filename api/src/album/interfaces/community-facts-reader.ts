import type { Tx } from '../../database/tx';

export interface CommunityFacts {
  joinedStudyRoom: boolean;
  publishedPost: boolean;
}

export interface CommunityFactsReader {
  factsOf(tx: Tx, userId: string): Promise<CommunityFacts>;
}

export const COMMUNITY_FACTS_READER = Symbol('COMMUNITY_FACTS_READER');
