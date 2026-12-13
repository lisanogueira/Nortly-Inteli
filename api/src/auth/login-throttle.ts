import { Inject, Injectable } from '@nestjs/common';
import { RateLimitedError } from '../common/app-error';
import { CLOCK, type Clock } from '../common/clock';
import { normalizeEmail } from '../common/email';
import { loginFailureLimit, loginFailureTrackedEmails } from '../config/rate-limits';

interface FailureWindow {
  failures: number;
  startedAt: number;
}

@Injectable()
export class LoginThrottle {
  private readonly windows = new Map<string, FailureWindow>();

  constructor(@Inject(CLOCK) private readonly clock: Clock) {}

  assertAllowed(email: string): void {
    const key = normalizeEmail(email);
    const window = this.activeWindow(key);
    if (!window || window.failures < loginFailureLimit.max) return;
    const remaining = window.startedAt + loginFailureLimit.timeWindow - this.clock.now().getTime();
    throw new RateLimitedError(Math.max(1, Math.ceil(remaining / 1000)));
  }

  recordFailure(email: string): void {
    const key = normalizeEmail(email);
    const window = this.activeWindow(key);
    if (window) {
      window.failures += 1;
      return;
    }
    this.makeRoom();
    this.windows.set(key, { failures: 1, startedAt: this.clock.now().getTime() });
  }

  clear(email: string): void {
    this.windows.delete(normalizeEmail(email));
  }

  private activeWindow(key: string): FailureWindow | null {
    const window = this.windows.get(key);
    if (!window) return null;
    if (this.isExpired(window)) {
      this.windows.delete(key);
      return null;
    }
    return window;
  }

  private isExpired(window: FailureWindow): boolean {
    return this.clock.now().getTime() - window.startedAt >= loginFailureLimit.timeWindow;
  }

  private makeRoom(): void {
    if (this.windows.size < loginFailureTrackedEmails) return;
    for (const [key, window] of this.windows) {
      if (this.isExpired(window)) this.windows.delete(key);
    }
    if (this.windows.size < loginFailureTrackedEmails) return;
    const oldest = this.windows.keys().next();
    if (!oldest.done) this.windows.delete(oldest.value);
  }
}
