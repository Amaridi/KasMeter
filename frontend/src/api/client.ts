import type { ApiKey, CallLog, DashboardData, Invoice, ModelPrice, NewKeyInput, PriceSummary, Session, Transaction } from '@/types/models';

/** Contract the real TS backend will implement. Pages only depend on this. */
export interface ApiClient {
  login(email: string): Promise<Session>;
  getDashboard(signal?: AbortSignal): Promise<DashboardData>;
  getPrices(signal?: AbortSignal): Promise<{ summary: PriceSummary; models: ModelPrice[]; transactions: Transaction[] }>;
  getCallLogs(signal?: AbortSignal): Promise<CallLog[]>;
  getInvoices(signal?: AbortSignal): Promise<Invoice[]>;
  getKeys(signal?: AbortSignal): Promise<ApiKey[]>;
  addKey(input: NewKeyInput): Promise<ApiKey>;
}
