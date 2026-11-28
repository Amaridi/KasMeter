import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ModelsService } from './models.service';

@ApiTags('modèles')
@Controller('models')
export class ModelsController {
  constructor(private readonly models: ModelsService) {}

  @Get()
  @ApiOperation({ summary: 'Comparatif des prix des modèles (OpenRouter, en €)' })
  @ApiQuery({ name: 'provider', required: false })
  async list(@Query('provider') provider?: string) {
    const all = await this.models.list();
    return provider ? all.filter((m) => m.provider === provider) : all;
  }
}
