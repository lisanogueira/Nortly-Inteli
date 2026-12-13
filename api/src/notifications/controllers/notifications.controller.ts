import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  preferencesPatchSchema,
  type NotificationCenter,
  type NotificationPreferencesView,
  type PreferencesPatch,
} from '../dtos/notifications.dto';
import { GetPreferencesUseCase } from '../use-cases/get-preferences.use-case';
import { ListNotificationsUseCase } from '../use-cases/list-notifications.use-case';
import { MarkNotificationReadUseCase } from '../use-cases/mark-notification-read.use-case';
import { UpdatePreferencesUseCase } from '../use-cases/update-preferences.use-case';

@Controller('notifications')
export class NotificationsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetPreferencesUseCase) private readonly getPreferences: GetPreferencesUseCase,
    @Inject(UpdatePreferencesUseCase) private readonly updatePreferences: UpdatePreferencesUseCase,
    @Inject(ListNotificationsUseCase) private readonly list: ListNotificationsUseCase,
    @Inject(MarkNotificationReadUseCase) private readonly markRead: MarkNotificationReadUseCase,
  ) {}

  @Get('preferences')
  preferences(): Promise<NotificationPreferencesView> {
    return this.getPreferences.execute(getPrincipal(this.cls).userId);
  }

  @Patch('preferences')
  update(
    @Body(new ZodValidationPipe(preferencesPatchSchema)) body: PreferencesPatch,
  ): Promise<NotificationPreferencesView> {
    return this.updatePreferences.execute(getPrincipal(this.cls).userId, body);
  }

  @Get()
  center(): Promise<NotificationCenter> {
    return this.list.execute(getPrincipal(this.cls).userId);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.OK)
  read(@Param('id') id: string): Promise<NotificationCenter> {
    return this.markRead.execute(getPrincipal(this.cls).userId, id);
  }
}
