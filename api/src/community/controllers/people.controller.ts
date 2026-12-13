import { Controller, Get, Inject, Param } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import type { MentorList, PersonProfile } from '../dtos/people.dto';
import { GetPersonUseCase } from '../use-cases/get-person.use-case';
import { ListMentorsUseCase } from '../use-cases/list-mentors.use-case';

@Controller('community')
export class PeopleController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListMentorsUseCase) private readonly listMentors: ListMentorsUseCase,
    @Inject(GetPersonUseCase) private readonly getPerson: GetPersonUseCase,
  ) {}

  @Get('mentors')
  mentors(): Promise<MentorList> {
    return this.listMentors.execute(getPrincipal(this.cls).userId);
  }

  @Get('people/:personId')
  person(@Param('personId') personId: string): Promise<PersonProfile> {
    return this.getPerson.execute(getPrincipal(this.cls).userId, personId);
  }
}
