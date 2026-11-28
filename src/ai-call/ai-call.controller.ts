import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TraceService } from '../trace/trace.service';
import { BudgetService } from '../budget/budget.service';
import { AiCallDto, BudgetDto, VerifyDto } from '../trace/dto/ai-call.dto';

@ApiTags('trace')
@Controller()
export class AiCallController {
  constructor(private readonly trace: TraceService, private readonly budget: BudgetService) {}

  @Post('ai-call')
  @ApiOperation({ summary: "Trace un appel IA : vérifie le budget, grave l'empreinte SHA-256 dans une transaction Kaspa" })
  async aiCall(@Body() dto: AiCallDto) {
    const r = await this.trace.traceCall(dto);
    return { txHash: r.txHash, explorerUrl: r.explorerUrl, empreinte: r.empreinte, cout: r.cout, statut: r.statut, timestamp: r.timestamp };
  }

  @Get('traces')
  @ApiOperation({ summary: 'Toutes les traces (plus récentes en premier)' })
  traces() {
    return this.trace.all();
  }

  @Get('audit/:dossier')
  @ApiOperation({ summary: "Journal d'audit d'un dossier" })
  audit(@Param('dossier') dossier: string) {
    return this.trace.byDossier(dossier);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Chiffres clés : totaux, par équipe, par modèle, par client, par collaborateur' })
  stats() {
    return this.trace.stats();
  }

  @Get('invoice/:client')
  @ApiOperation({ summary: 'Facture détaillée par client, chaque ligne prouvée par un txHash' })
  invoice(@Param('client') client: string) {
    return this.trace.invoice(client);
  }

  @Post('verify')
  @ApiOperation({ summary: "Vérifie qu'un prompt correspond à l'empreinte gravée on-chain (via l'API publique Kaspa)" })
  verify(@Body() dto: VerifyDto) {
    return this.trace.verify(dto.txHash, dto.prompt);
  }

  @Put('budget/:equipe')
  @ApiOperation({ summary: "Fixe le budget (€) d'une équipe" })
  setBudget(@Param('equipe') equipe: string, @Body() dto: BudgetDto) {
    return this.budget.setBudget(equipe, dto.montant);
  }
}
