import { Injectable } from '@nestjs/common';
import { KaspaService } from '../kaspa/kaspa.service';
import { BudgetService } from '../budget/budget.service';
import { ModelsService } from '../models/models.service';
import { AiCallDto } from './dto/ai-call.dto';
import { MOCK_STATS, MOCK_TRACE } from '../common/mocks';

export type TraceRecord = typeof MOCK_TRACE;

/**
 * Cœur de KasTrace.
 * TODO B3 : traceCall() = coût → checkBudget → sha256(prompt) + sha256(méta)
 * → payload {"app":"kastrace","v":1,"p","m"} → KaspaService → enregistrement en mémoire.
 * TODO B4 : verify() via KaspaService.fetchTransaction().
 */
@Injectable()
export class TraceService {
  constructor(
    private readonly kaspa: KaspaService,
    private readonly budget: BudgetService,
    private readonly models: ModelsService,
  ) {}

  async traceCall(dto: AiCallDto): Promise<TraceRecord> {
    return { ...MOCK_TRACE, ...dto, cout: dto.coutEstime ?? MOCK_TRACE.cout, timestamp: new Date().toISOString() };
  }

  all(): TraceRecord[] {
    return [MOCK_TRACE];
  }

  byDossier(dossier: string): TraceRecord[] {
    return [{ ...MOCK_TRACE, dossier }];
  }

  stats() {
    return { ...MOCK_STATS, kaspa: this.kaspa.status() };
  }

  invoice(client: string) {
    const { timestamp, dossier, collaborateur, modele, cout, txHash, explorerUrl, statut } = MOCK_TRACE;
    return {
      client,
      emiseLe: new Date().toISOString(),
      nbAppels: 1,
      totalEur: cout,
      fraisReseauKas: MOCK_TRACE.feesKas,
      lignes: [{ timestamp, dossier, collaborateur, modele, cout, txHash, explorerUrl, statut }],
    };
  }

  async verify(txHash: string, _prompt: string) {
    return {
      valide: true,
      empreinte: MOCK_TRACE.empreinte,
      empreinteOnChain: MOCK_TRACE.empreinte,
      acceptee: true,
      explorerUrl: 'https://explorer-tn10.kaspa.org/txs/' + txHash,
    };
  }
}
