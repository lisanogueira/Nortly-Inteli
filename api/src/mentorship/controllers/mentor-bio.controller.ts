import { Body, Controller, Inject, Patch } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  mentorBioBodySchema,
  type MentorBioBody,
  type MentorshipState,
} from '../dtos/mentorship.dto';
import { UpdateMentorBioUseCase } from '../use-cases/update-mentor-bio.use-case';

@Controller('profile')
export class MentorBioController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(UpdateMentorBioUseCase) private readonly updateBio: UpdateMentorBioUseCase,
  ) {}

  @Patch('mentor-bio')
  bio(
    @Body(new ZodValidationPipe(mentorBioBodySchema)) body: MentorBioBody,
  ): Promise<MentorshipState> {
    return this.updateBio.execute(getPrincipal(this.cls).userId, body);
  }
}
