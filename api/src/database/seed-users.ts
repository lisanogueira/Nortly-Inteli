import { demoIdentity } from '../auth';
import { newId } from '../common/ids';
import type { Tx } from './tx';

export const seedPassword = 'nortly123';

export async function seedUsers(tx: Tx, passwordHash: string): Promise<void> {
  await tx.user.create({
    data: {
      id: newId(),
      email: demoIdentity.email,
      name: demoIdentity.name,
      phone: '+5511999990000',
      passwordHash,
      provider: 'email',
      role: 'user',
      oauthIdentities: {
        create: [
          { id: newId(), provider: 'google', subject: demoIdentity.subject },
          { id: newId(), provider: 'github', subject: demoIdentity.subject },
        ],
      },
    },
  });
  await tx.user.create({
    data: {
      id: newId(),
      email: 'admin@nortly.dev',
      name: 'Admin',
      passwordHash,
      provider: 'email',
      role: 'admin',
    },
  });
}
