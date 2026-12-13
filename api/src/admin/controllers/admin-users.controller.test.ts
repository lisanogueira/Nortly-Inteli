import { STAFF_KEY, staffRequirement } from '../../common/staff.decorator';
import { AdminUsersController } from './admin-users.controller';

function requirementOf(method: string): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(AdminUsersController.prototype, method);
  return Reflect.getMetadata(STAFF_KEY, descriptor?.value as object);
}

it('requires a recent MFA to ban or delete an account', () => {
  for (const method of ['ban', 'deletion']) {
    expect(requirementOf(method)).toEqual(staffRequirement('account.destroy', { recentMfa: true }));
  }
});

it('keeps reading, suspending and reactivating behind account.manage without recent MFA', () => {
  for (const method of ['list', 'detail', 'suspension', 'reactivation'] as const) {
    expect(requirementOf(method)).toEqual(staffRequirement('account.manage'));
  }
});
