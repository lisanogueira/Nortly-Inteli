import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { notificationCenter } from '../domain/notification-center';
import type { NotificationCenter } from '../dtos/notifications.dto';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
} from '../interfaces/notification.repository';

@Injectable()
export class ListNotificationsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
  ) {}

  execute(userId: string): Promise<NotificationCenter> {
    return this.database.transaction(async (tx) => {
      const rows = await this.notifications.list(tx, userId, productRules.notificationCenterLimit);
      return notificationCenter(rows);
    });
  }
}
