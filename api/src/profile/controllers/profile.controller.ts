import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { rateLimits } from '../../config/rate-limits';
import {
  aboutBodySchema,
  avatarBodySchema,
  privacyPatchSchema,
  type AboutBody,
  type AvatarBody,
  type AvatarView,
  type Connections,
  type PrivacyPatch,
  type PrivacySettingsView,
  type ProfileOverview,
} from '../dtos/profile.dto';
import { ConnectProviderUseCase } from '../use-cases/connect-provider.use-case';
import { DisconnectProviderUseCase } from '../use-cases/disconnect-provider.use-case';
import { GetProfileUseCase } from '../use-cases/get-profile.use-case';
import { RemoveAvatarUseCase } from '../use-cases/remove-avatar.use-case';
import { SetAvatarUseCase } from '../use-cases/set-avatar.use-case';
import { UpdateAboutUseCase } from '../use-cases/update-about.use-case';
import { UpdatePrivacyUseCase } from '../use-cases/update-privacy.use-case';

const invalidAbout = { code: 'invalid_about', message: 'Invalid profile details' };
const invalidAvatar = { code: 'invalid_avatar', message: 'Invalid image' };

@Controller('profile')
export class ProfileController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetProfileUseCase) private readonly getProfile: GetProfileUseCase,
    @Inject(UpdatePrivacyUseCase) private readonly updatePrivacy: UpdatePrivacyUseCase,
    @Inject(UpdateAboutUseCase) private readonly updateAbout: UpdateAboutUseCase,
    @Inject(ConnectProviderUseCase) private readonly connectProvider: ConnectProviderUseCase,
    @Inject(DisconnectProviderUseCase)
    private readonly disconnectProvider: DisconnectProviderUseCase,
    @Inject(SetAvatarUseCase) private readonly setAvatar: SetAvatarUseCase,
    @Inject(RemoveAvatarUseCase) private readonly removeAvatar: RemoveAvatarUseCase,
  ) {}

  @Get()
  profile(): Promise<ProfileOverview> {
    return this.getProfile.execute(getPrincipal(this.cls).userId);
  }

  @Patch('privacy')
  privacy(
    @Body(new ZodValidationPipe(privacyPatchSchema)) body: PrivacyPatch,
  ): Promise<PrivacySettingsView> {
    return this.updatePrivacy.execute(getPrincipal(this.cls).userId, body);
  }

  @Patch('about')
  async about(
    @Body(new ZodValidationPipe(aboutBodySchema, invalidAbout)) body: AboutBody,
  ): Promise<ProfileOverview> {
    const { userId } = getPrincipal(this.cls);
    await this.updateAbout.execute(userId, body);
    return this.getProfile.execute(userId);
  }

  @RateLimit(rateLimits.avatarUpload)
  @Put('avatar')
  avatar(
    @Body(new ZodValidationPipe(avatarBodySchema, invalidAvatar)) body: AvatarBody,
  ): Promise<AvatarView> {
    return this.setAvatar.execute(getPrincipal(this.cls).userId, body.image);
  }

  @Delete('avatar')
  clearAvatar(): Promise<AvatarView> {
    return this.removeAvatar.execute(getPrincipal(this.cls).userId);
  }

  @RateLimit(rateLimits.connectProfile)
  @Post('connections/:provider')
  @HttpCode(HttpStatus.OK)
  connect(@Param('provider') provider: string, @Body() body: unknown): Promise<Connections> {
    return this.connectProvider.execute(getPrincipal(this.cls).userId, provider, body);
  }

  @Delete('connections/:provider')
  disconnect(@Param('provider') provider: string): Promise<Connections> {
    return this.disconnectProvider.execute(getPrincipal(this.cls).userId, provider);
  }
}
