import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { KaspaService } from './kaspa.service';

@ApiTags('kaspa')
@Controller('kaspa')
export class KaspaController {
  constructor(private readonly kaspa: KaspaService) {}

  @Get('status')
  @ApiOperation({ summary: 'État du wallet et de la connexion au réseau Kaspa' })
  status() {
    return this.kaspa.status();
  }
}
