import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TraceService } from '../trace/trace.service';

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(private readonly trace: TraceService) {}

  @Get(':sha256')
  @ApiOperation({ summary: 'Ce document a-t-il été envoyé à une IA ? Recherche des traces par empreinte SHA-256' })
  bySha256(@Param('sha256') sha256: string) {
    if (!/^[0-9a-fA-F]{64}$/.test(sha256)) throw new BadRequestException('sha256 doit faire 64 caractères hexadécimaux');
    return this.trace.byDocument(sha256);
  }
}
