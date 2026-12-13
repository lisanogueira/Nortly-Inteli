import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { blockNumberSchema, submitBlockSchema, type SubmitBlockBody } from '../dtos/simulado.dto';
import { SimuladoUseCase, type AttemptListResponse } from '../use-cases/simulado.use-case';

type AttemptView = Awaited<ReturnType<SimuladoUseCase['get']>>;

@Controller('simulado')
export class SimuladoController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(SimuladoUseCase) private readonly simulado: SimuladoUseCase,
  ) {}

  @Get('attempts')
  list(): Promise<AttemptListResponse> {
    return this.simulado.list(getPrincipal(this.cls).userId);
  }

  @Post('attempts')
  @HttpCode(HttpStatus.CREATED)
  start(): Promise<AttemptView> {
    return this.simulado.start(getPrincipal(this.cls).userId);
  }

  @Get('attempts/:id')
  get(@Param('id') id: string): Promise<AttemptView> {
    return this.simulado.get(getPrincipal(this.cls).userId, id);
  }

  @Post('attempts/:id/blocks/:number')
  @HttpCode(HttpStatus.OK)
  submit(
    @Param('id') id: string,
    @Param('number', new ZodValidationPipe(blockNumberSchema)) number: number,
    @Body(new ZodValidationPipe(submitBlockSchema)) body: SubmitBlockBody,
  ): Promise<AttemptView> {
    return this.simulado.submit(getPrincipal(this.cls).userId, id, number, body);
  }
}
