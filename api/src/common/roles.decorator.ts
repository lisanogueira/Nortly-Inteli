import { SetMetadata, type CustomDecorator } from '@nestjs/common';
import type { Role } from './principal';

export const ROLES_KEY = 'roles';

export function Roles(...roles: Role[]): CustomDecorator {
  return SetMetadata(ROLES_KEY, roles);
}
