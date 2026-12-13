import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import {
  CONTENT_REMOVAL_REPOSITORY,
  type ContentRemovalRepository,
  type RemovableTarget,
} from './interfaces/content-removal.repository';

@Injectable()
export class ContentRemoval {
  constructor(
    @Inject(CONTENT_REMOVAL_REPOSITORY) private readonly removals: ContentRemovalRepository,
  ) {}

  remove(tx: Tx, target: RemovableTarget, at: Date): Promise<boolean> {
    return this.removals.remove(tx, target, at);
  }

  restore(tx: Tx, target: RemovableTarget): Promise<boolean> {
    return this.removals.restore(tx, target);
  }
}
