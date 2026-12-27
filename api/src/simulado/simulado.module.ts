import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { SimuladoController } from './controllers/simulado.controller';
import { SIMULADO_REPOSITORY } from './interfaces/simulado.repository';
import { PrismaSimuladoRepository } from './repositories/prisma-simulado.repository';
import { SimuladoFacts } from './simulado-facts';
import { SimuladoUseCase } from './use-cases/simulado.use-case';

@Module({
  controllers: [SimuladoController],
  providers: [
    { provide: SIMULADO_REPOSITORY, useClass: PrismaSimuladoRepository },
    { provide: CLOCK, useValue: systemClock },
    SimuladoUseCase,
    SimuladoFacts,
  ],
  exports: [SimuladoFacts],
})
export class SimuladoModule {}
