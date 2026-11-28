import type { AiCallInput, AiCallResult, Invoice, KaspaStatus, ModelPrice, Session, Stats, Trace, VerifyResult } from '@/types/models';

/** Contrat implémenté par le back NestJS (docs/plan.md, section 3). Les pages ne dépendent que de cette interface. */
export interface ApiClient {
  login(email: string): Promise<Session>;
  getStatus(signal?: AbortSignal): Promise<KaspaStatus>;
  getStats(signal?: AbortSignal): Promise<Stats>;
  getTraces(signal?: AbortSignal): Promise<Trace[]>;
  getAudit(dossier: string, signal?: AbortSignal): Promise<Trace[]>;
  getModels(signal?: AbortSignal): Promise<ModelPrice[]>;
  getInvoice(client: string, signal?: AbortSignal): Promise<Invoice>;
  traceCall(input: AiCallInput): Promise<AiCallResult>;
  verify(txHash: string, prompt: string): Promise<VerifyResult>;
}
