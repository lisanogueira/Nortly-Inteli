import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { NotificationsModule } from '../notifications';
import { ProfileModule } from '../profile';
import { ProgressModule } from '../progress';
import { RankingModule } from '../ranking';
import { RoomsModule } from '../rooms';
import { TrailModule } from '../trail';
import { ShellController } from './controllers/shell.controller';
import { GetShellSummaryUseCase } from './use-cases/get-shell-summary.use-case';

@Module({
  imports: [
    AuthModule,
    TrailModule,
    ProfileModule,
    ProgressModule,
    RankingModule,
    RoomsModule,
    NotificationsModule,
  ],
  controllers: [ShellController],
  providers: [{ provide: CLOCK, useValue: systemClock }, GetShellSummaryUseCase],
})
export class ShellModule {}
