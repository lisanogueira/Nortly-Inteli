import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  AuditCursor,
  AuditEvent,
  AuditFilter,
  AuditRepository,
  AuditSnapshot,
} from '../interfaces/audit.repository';

const snapshotSchema = z.record(z.string(), z.json()).nullable();

interface AuditEventRow extends Omit<AuditEvent, 'before' | 'after'> {
  before: unknown;
  after: unknown;
}

function toEvent(row: AuditEventRow): AuditEvent {
  return {
    ...row,
    before: snapshotSchema.parse(row.before),
    after: snapshotSchema.parse(row.after),
  };
}

function snapshot(value: AuditSnapshot | null): AuditSnapshot | typeof Prisma.DbNull {
  return value ?? Prisma.DbNull;
}

function whereFor(filter: AuditFilter, after: AuditCursor | null): Prisma.AuditEventWhereInput {
  const conditions: Prisma.AuditEventWhereInput[] = [];
  if (filter.actorId !== undefined) conditions.push({ actorId: filter.actorId });
  if (filter.action !== undefined) conditions.push({ action: filter.action });
  if (filter.actions !== undefined) conditions.push({ action: { in: [...filter.actions] } });
  if (filter.actionPrefixes !== undefined) {
    conditions.push({
      OR: filter.actionPrefixes.map((prefix) => ({ action: { startsWith: prefix } })),
    });
  }
  if (filter.targetType !== undefined) conditions.push({ targetType: filter.targetType });
  if (filter.targetId !== undefined) conditions.push({ targetId: filter.targetId });
  if (filter.from !== undefined) conditions.push({ at: { gte: filter.from } });
  if (filter.to !== undefined) conditions.push({ at: { lte: filter.to } });
  if (after !== null) {
    conditions.push({ OR: [{ at: { lt: after.at } }, { at: after.at, id: { lt: after.id } }] });
  }
  return { AND: conditions };
}

@Injectable()
export class PrismaAuditRepository implements AuditRepository {
  async insert(tx: Tx, event: AuditEvent): Promise<void> {
    await tx.auditEvent.create({
      data: { ...event, before: snapshot(event.before), after: snapshot(event.after) },
    });
  }

  async list(
    tx: Tx,
    filter: AuditFilter,
    after: AuditCursor | null,
    limit: number,
  ): Promise<AuditEvent[]> {
    const rows = await tx.auditEvent.findMany({
      where: whereFor(filter, after),
      orderBy: [{ at: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return rows.map(toEvent);
  }

  count(tx: Tx, filter: AuditFilter): Promise<number> {
    return tx.auditEvent.count({ where: whereFor(filter, null) });
  }

  async deleteBefore(tx: Tx, cutoff: Date): Promise<number> {
    const result = await tx.auditEvent.deleteMany({ where: { at: { lt: cutoff } } });
    return result.count;
  }
}
