import { Inject, Injectable } from '@nestjs/common';
import { AppError, ConflictError, NotFoundError } from '../common/app-error';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import {
  accessStateOf,
  isSanctionActive,
  type AccessSnapshot,
  type AccessState,
} from './domain/access-state';
import {
  ACCOUNT_SANCTION_REPOSITORY,
  type AccountFacts,
  type AccountSanctionRepository,
  type SanctionRecord,
} from './interfaces/account-sanction.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from './interfaces/refresh-token.repository';

export interface SanctionCommand {
  userId: string;
  reason: string;
  caseId: string | null;
  actorId: string;
  expectedVersion: number | null;
}

export interface SuspendCommand extends SanctionCommand {
  days: number;
}

export interface LiftCommand {
  userId: string;
  actorId: string;
  expectedVersion: number | null;
}

export interface SanctionOutcome {
  sanction: SanctionRecord;
  version: number;
}

const millisecondsPerDay = 86_400_000;

@Injectable()
export class AccountAccess {
  constructor(
    @Inject(ACCOUNT_SANCTION_REPOSITORY) private readonly sanctions: AccountSanctionRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async snapshot(tx: Tx, userId: string, at: Date): Promise<AccessSnapshot> {
    const facts = await this.sanctions.findFacts(tx, userId);
    if (!facts) return { state: { status: 'closed' }, passwordChangedAt: null };
    const history = await this.sanctions.listForUser(tx, userId);
    return {
      state: accessStateOf(facts.closedAt, history, at),
      passwordChangedAt: facts.passwordChangedAt,
    };
  }

  async state(tx: Tx, userId: string, at: Date): Promise<AccessState> {
    return (await this.snapshot(tx, userId, at)).state;
  }

  async restriction(tx: Tx, userId: string, at: Date): Promise<AccessState> {
    return accessStateOf(null, await this.sanctions.listForUser(tx, userId), at);
  }

  history(tx: Tx, userId: string): Promise<SanctionRecord[]> {
    return this.sanctions.listForUser(tx, userId);
  }

  async suspend(tx: Tx, command: SuspendCommand, at: Date): Promise<SanctionOutcome> {
    const current = await this.open(tx, command, at);
    if (current.state.status === 'banned') {
      throw new ConflictError('already_banned', 'The account is already banned');
    }
    const endsAt = new Date(at.getTime() + command.days * millisecondsPerDay);
    return this.apply(tx, command, current, { kind: 'suspension', startsAt: at, endsAt }, at);
  }

  async ban(tx: Tx, command: SanctionCommand, at: Date): Promise<SanctionOutcome> {
    const current = await this.open(tx, command, at);
    if (current.state.status === 'banned') {
      throw new ConflictError('already_banned', 'The account is already banned');
    }
    return this.apply(tx, command, current, { kind: 'ban', startsAt: at, endsAt: null }, at);
  }

  async lift(tx: Tx, command: LiftCommand, at: Date): Promise<SanctionOutcome> {
    const current = await this.open(tx, command, at);
    if (current.state.status !== 'suspended') {
      throw new ConflictError('not_suspended', 'The account is not suspended');
    }
    const active = current.history.filter((sanction) => isSanctionActive(sanction, at));
    await this.sanctions.lift(
      tx,
      active.map((sanction) => sanction.id),
      at,
      command.actorId,
    );
    const version = await this.bump(tx, command, at);
    const [lifted] = active;
    if (!lifted) throw new ConflictError('not_suspended', 'The account is not suspended');
    return { sanction: { ...lifted, liftedAt: at, liftedBy: command.actorId }, version };
  }

  async beginClosure(
    tx: Tx,
    command: { userId: string; expectedVersion: number | null },
    at: Date,
  ): Promise<number> {
    await this.open(tx, command, at);
    return this.bump(tx, command, at);
  }

  async liftSanction(tx: Tx, sanctionId: string, actorId: string, at: Date): Promise<boolean> {
    const sanction = await this.sanctions.find(tx, sanctionId);
    if (sanction?.kind !== 'suspension' || !isSanctionActive(sanction, at)) return false;
    const lifted = await this.sanctions.lift(tx, [sanction.id], at, actorId);
    if (lifted === 0) return false;
    await this.sanctions.bumpVersion(tx, sanction.userId, null);
    return true;
  }

  private async open(
    tx: Tx,
    command: { userId: string; expectedVersion: number | null },
    at: Date,
  ) {
    const facts = await this.sanctions.findFacts(tx, command.userId);
    if (!facts) throw new NotFoundError('User not found', 'user_not_found');
    if (facts.closedAt !== null) {
      throw new ConflictError('account_closed', 'The account is closed');
    }
    const history = await this.sanctions.listForUser(tx, command.userId);
    const state = accessStateOf(facts.closedAt, history, at);
    if (command.expectedVersion !== null && facts.adminVersion !== command.expectedVersion) {
      throw this.stale(facts, state);
    }
    return { facts, state, history };
  }

  private async apply(
    tx: Tx,
    command: SanctionCommand,
    current: { history: SanctionRecord[] },
    window: Pick<SanctionRecord, 'kind' | 'startsAt' | 'endsAt'>,
    at: Date,
  ): Promise<SanctionOutcome> {
    const replaced = current.history.filter((sanction) => isSanctionActive(sanction, at));
    await this.sanctions.lift(
      tx,
      replaced.map((sanction) => sanction.id),
      at,
      command.actorId,
    );
    const sanction: SanctionRecord = {
      id: newId(),
      userId: command.userId,
      reason: command.reason,
      caseId: command.caseId,
      createdBy: command.actorId,
      liftedAt: null,
      liftedBy: null,
      ...window,
    };
    await this.sanctions.insert(tx, sanction);
    await this.refreshTokens.revokeAllForUser(tx, command.userId, at);
    const version = await this.bump(tx, command, at);
    return { sanction, version };
  }

  private async bump(
    tx: Tx,
    command: { userId: string; expectedVersion: number | null },
    at: Date,
  ): Promise<number> {
    const version = await this.sanctions.bumpVersion(tx, command.userId, command.expectedVersion);
    if (version !== null) return version;
    const facts = await this.sanctions.findFacts(tx, command.userId);
    if (!facts) throw new NotFoundError('User not found', 'user_not_found');
    throw this.stale(facts, await this.state(tx, command.userId, at));
  }

  private stale(facts: AccountFacts, state: AccessState): AppError {
    return new AppError(409, 'stale_version', 'The account changed since it was loaded', {
      currentVersion: facts.adminVersion,
      status: state.status,
    });
  }
}
