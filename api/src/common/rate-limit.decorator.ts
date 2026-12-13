import type { CustomDecorator } from '@nestjs/common';
import { RouteConfig } from '@nestjs/platform-fastify';
import type { RateLimitRule } from '../config/rate-limits';

export function RateLimit(rule: RateLimitRule): CustomDecorator {
  return RouteConfig({ rateLimit: rule });
}
