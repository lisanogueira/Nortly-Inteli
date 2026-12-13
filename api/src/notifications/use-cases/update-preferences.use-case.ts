import { Inject, Injectable } from '@nestjs/common';
import { UnprocessableError } from '../../common/app-error';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { definedPreferences, isValidTime } from '../domain/preferences';
import type { NotificationPreferencesView, PreferencesPatch } from '../dtos/notifications.dto';
import {
  NOTIFICATION_PREFERENCES_REPOSITORY,
  type NotificationPreferencesRepository,
} from '../interfaces/notification-preferences.repository';

@Injectable()
export class UpdatePreferencesUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(NOTIFICATION_PREFERENCES_REPOSITORY)
    private readonly preferences: NotificationPreferencesRepository,
  ) {}

  async execute(userId: string, patch: PreferencesPatch): Promise<NotificationPreferencesView> {
    if (patch.reminderTime !== undefined && !isValidTime(patch.reminderTime)) {
      throw new UnprocessableError('invalid_time', 'Reminder time must be HH:MM');
    }
    return this.database.transaction(async (tx) => ({
      ...(await this.preferences.save(tx, userId, definedPreferences(patch))),
      streakRiskTime: productRules.streakRiskTime,
      maxPerDay: productRules.pushPerDay,
    }));
  }
}
