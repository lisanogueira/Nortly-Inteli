import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import type { NotificationPreferencesView } from '../dtos/notifications.dto';
import {
  NOTIFICATION_PREFERENCES_REPOSITORY,
  type NotificationPreferencesRepository,
} from '../interfaces/notification-preferences.repository';

@Injectable()
export class GetPreferencesUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(NOTIFICATION_PREFERENCES_REPOSITORY)
    private readonly preferences: NotificationPreferencesRepository,
  ) {}

  execute(userId: string): Promise<NotificationPreferencesView> {
    return this.database.transaction(async (tx) => ({
      ...(await this.preferences.find(tx, userId)),
      streakRiskTime: productRules.streakRiskTime,
      maxPerDay: productRules.pushPerDay,
    }));
  }
}
