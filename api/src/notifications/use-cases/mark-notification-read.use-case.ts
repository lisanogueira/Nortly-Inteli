import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { notificationCenter } from '../domain/notification-center';
import type { NotificationCenter } from '../dtos/notifications.dto';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
} from '../interfaces/notification.repository';

@Injectable()
export class MarkNotificationReadUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
  ) {}

  execute(userId: string, notificationId: string): Promise<NotificationCenter> {
    return this.database.transaction(async (tx) => {
      const found = await this.notifications.markRead(tx, userId, notificationId, this.clock.now());
      if (!found) throw new NotFoundError('Notification not found');
      const rows = await this.notifications.list(tx, userId, productRules.notificationCenterLimit);
      return notificationCenter(rows);
    });
  }
}
