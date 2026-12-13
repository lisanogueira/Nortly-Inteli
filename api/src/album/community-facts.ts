import { Inject, Injectable } from '@nestjs/common';
import { PostPublisher } from '../community';
import type { Tx } from '../database/tx';
import { RoomFacts } from '../rooms';
import type { CommunityFacts, CommunityFactsReader } from './interfaces/community-facts-reader';

@Injectable()
export class LiveCommunityFacts implements CommunityFactsReader {
  constructor(
    @Inject(RoomFacts) private readonly rooms: RoomFacts,
    @Inject(PostPublisher) private readonly posts: PostPublisher,
  ) {}

  async factsOf(tx: Tx, userId: string): Promise<CommunityFacts> {
    const joinedStudyRoom = await this.rooms.hasJoined(tx, userId);
    const publishedPost = await this.posts.hasPublished(tx, userId);
    return { joinedStudyRoom, publishedPost };
  }
}
