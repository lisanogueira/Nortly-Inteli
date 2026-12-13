import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { cursorInstant, decodeCursor, encodeCursor, invalidCursor } from '../common/cursor';
import type { Tx } from '../database/tx';
import { accessStateOf } from './domain/access-state';
import {
  USER_DIRECTORY_REPOSITORY,
  type DirectoryDetailRow,
  type DirectoryRow,
  type DirectoryStatus,
  type UserDirectoryRepository,
} from './interfaces/user-directory.repository';

export interface DirectoryEntry extends DirectoryRow {
  status: DirectoryStatus;
}

export interface DirectoryDetail extends DirectoryDetailRow {
  status: DirectoryStatus;
}

export interface DirectoryRequest {
  prefix: string | null;
  status: DirectoryStatus | null;
  cursor: string | null;
  limit: number;
}

export interface DirectoryPage {
  items: DirectoryEntry[];
  nextCursor: string | null;
}

const cursorSchema = z.tuple([
  z.enum(['open', 'suspended', 'banned', 'closed', 'all']),
  z.string(),
  cursorInstant,
  z.string().min(1).max(64),
]);

function statusOf(row: DirectoryRow, at: Date): DirectoryStatus {
  return accessStateOf(row.closedAt, row.sanctions, at).status;
}

@Injectable()
export class UserDirectory {
  constructor(
    @Inject(USER_DIRECTORY_REPOSITORY) private readonly directory: UserDirectoryRepository,
  ) {}

  countCreated(tx: Tx, from: Date, to: Date): Promise<number> {
    return this.directory.countCreatedBetween(tx, from, to);
  }

  async search(tx: Tx, request: DirectoryRequest, at: Date): Promise<DirectoryPage> {
    const after = request.cursor === null ? null : this.readCursor(request);
    const rows = await this.directory.search(tx, {
      prefix: request.prefix,
      status: request.status,
      at,
      after,
      limit: request.limit + 1,
    });
    const items = rows.slice(0, request.limit);
    const last = items.at(-1);
    const nextCursor =
      rows.length > request.limit && last
        ? encodeCursor([
            request.status ?? 'all',
            request.prefix ?? '',
            last.createdAt.toISOString(),
            last.id,
          ])
        : null;
    return { items: items.map((row) => ({ ...row, status: statusOf(row, at) })), nextCursor };
  }

  async find(tx: Tx, userId: string, at: Date): Promise<DirectoryDetail | null> {
    const row = await this.directory.find(tx, userId);
    return row ? { ...row, status: statusOf(row, at) } : null;
  }

  private readCursor(request: DirectoryRequest) {
    const [status, prefix, at, id] = decodeCursor(request.cursor ?? '', cursorSchema);
    if (status !== (request.status ?? 'all') || prefix !== (request.prefix ?? '')) {
      throw invalidCursor();
    }
    return { at, id };
  }
}
