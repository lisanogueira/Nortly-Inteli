import { Controller, Get, Inject } from '@nestjs/common';
import { Public } from '../../common/public.decorator';
import type { PublicConfig } from '../dtos/config.dto';
import { GetPublicConfigUseCase } from '../use-cases/get-public-config.use-case';

@Controller('config')
export class ConfigController {
  constructor(@Inject(GetPublicConfigUseCase) private readonly getConfig: GetPublicConfigUseCase) {}

  @Public()
  @Get()
  config(): Promise<PublicConfig> {
    return this.getConfig.execute();
  }
}
