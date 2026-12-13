import { Injectable } from '@nestjs/common';

@Injectable()
export class InFlightAnalyses {
  private readonly userIds = new Set<string>();

  tryAcquire(userId: string): boolean {
    if (this.userIds.has(userId)) return false;
    this.userIds.add(userId);
    return true;
  }

  release(userId: string): void {
    this.userIds.delete(userId);
  }
}
