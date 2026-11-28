import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TraceService } from '../trace/trace.service';
import { IntegrityService } from '../trace/integrity.service';
import { TamperDto } from '../trace/dto/tamper.dto';

@ApiTags('integrite')
@Controller()
export class IntegrityController {
  constructor(private readonly integrity: IntegrityService, private readonly trace: TraceService) {}

  @Get('verify/trace/:txHash')
  @ApiOperation({ summary: "Recalcule l'empreinte des métadonnées de la trace stockée et la compare au payload on-chain (m)" })
  verifyTrace(@Param('txHash') txHash: string) {
    return this.integrity.verifyTrace(txHash);
  }

  @Get('verify/invoice/:client')
  @ApiOperation({ summary: "Vérifie l'intégrité de toutes les lignes de la facture d'un client" })
  verifyInvoice(@Param('client') client: string) {
    return this.integrity.verifyInvoice(client);
  }

  @Post('demo/tamper/:txHash')
  @ApiTags('demo')
  @ApiOperation({ summary: 'Démo : modifie le coût de la trace stockée, sans toucher à la blockchain' })
  tamper(@Param('txHash') txHash: string, @Body() dto: TamperDto) {
    const r = this.trace.tamper(txHash, dto.cout);
    if (!r) throw new NotFoundException(`Trace inconnue : ${txHash}`);
    return r;
  }
}
