import type { AiCallInput, AiCallResult, DocumentLookup, Invoice, InvoiceIntegrity, KaspaStatus, ModelPrice, Session, Stats, TeamBudget, Trace, TraceIntegrity, VerifyResult } from '@/types/models';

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
  setBudget(equipe: string, montant: number): Promise<TeamBudget[]>;
  verifyTrace(txHash: string): Promise<TraceIntegrity>;
  verifyInvoice(client: string): Promise<InvoiceIntegrity>;
  /** Démo : modifie le coût de la trace stockée, sans toucher à la blockchain. */
  tamper(txHash: string, cout: number): Promise<Trace>;
  getDocument(sha256: string, signal?: AbortSignal): Promise<DocumentLookup>;
  verify(txHash: string, prompt: string): Promise<VerifyResult>;
}
