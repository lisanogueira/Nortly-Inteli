import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { ProjectLabController } from './controllers/project-lab.controller';
import { PROJECT_LAB_REPOSITORY } from './interfaces/project-lab.repository';
import { PrismaProjectLabRepository } from './repositories/prisma-project-lab.repository';
import { ProjectLabUseCase } from './use-cases/project-lab.use-case';

@Module({
  controllers: [ProjectLabController],
  providers: [
    { provide: PROJECT_LAB_REPOSITORY, useClass: PrismaProjectLabRepository },
    { provide: CLOCK, useValue: systemClock },
    ProjectLabUseCase,
  ],
})
export class ProjectLabModule {}
