import { adminHttp } from '@admin/shared/lib/http';
import {
  minimumSearchLength,
  userDetailDtoSchema,
  userListPageDtoSchema,
  type UserDetailDto,
} from '../schemas/user.schema';
import type {
  AdminUserDetail,
  UserAction,
  UserActionBody,
  UserListFilters,
  UserListPage,
  UserStatus,
} from '../interfaces/user.interface';

const actionsByStatus: Record<UserStatus, UserAction[]> = {
  open: ['suspend', 'ban', 'delete'],
  suspended: ['reactivate', 'ban', 'delete'],
  banned: ['delete'],
  closed: [],
};

function toDetail(dto: UserDetailDto): AdminUserDetail {
  const now = Date.now();
  return {
    ...dto,
    sanctions: dto.sanctions.map((sanction) => ({
      ...sanction,
      active:
        sanction.liftedAt === null &&
        (sanction.endsAt === null || Date.parse(sanction.endsAt) > now),
    })),
    availableActions: actionsByStatus[dto.status],
  };
}

const routes = {
  suspend: 'suspension',
  reactivate: 'reactivation',
  ban: 'ban',
  delete: 'deletion',
} as const satisfies Record<UserAction, string>;

export const usersService = {
  list: async (filters: UserListFilters, cursor: string | null): Promise<UserListPage> => {
    const q = filters.q.trim();
    const result = await adminHttp.get<unknown>('/users', {
      params: {
        limit: 20,
        ...(q.length >= minimumSearchLength ? { q } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(cursor ? { cursor } : {}),
      },
    });
    return userListPageDtoSchema.parse(result.data);
  },
  detail: async (userId: string): Promise<AdminUserDetail> => {
    const result = await adminHttp.get<unknown>(`/users/${userId}`);
    return toDetail(userDetailDtoSchema.parse(result.data));
  },
  act: async (
    userId: string,
    body: UserActionBody,
    idempotencyKey: string,
  ): Promise<AdminUserDetail> => {
    const { action, ...payload } = body;
    const result = await adminHttp.post<unknown>(`/users/${userId}/${routes[action]}`, payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return toDetail(userDetailDtoSchema.parse(result.data));
  },
};
