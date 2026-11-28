export interface Team { id: string; name: string; eur: number; tokens: number; members: string; budgetPct: number; color: string }
export interface DashboardData {
  month: string; user: string; spendEur: number; tokens: number; deltaPct: number;
  budgetEur: number; consumedPct: number; forecastEur: number;
  teams: Team[]; dailyUsage: number[];
}
export interface ModelPrice {
  id: string; name: string; provider: string; inputEur: number; outputEur: number;
  openRouterDeltaPct: number; benchmark: number; latencyS: number; usedByUs: boolean;
}
export interface PriceSummary { avgCostPerRequest: number; requests: number; savingEur: number; topModel: string; topModelPct: number }
export interface Transaction { id: string; initial: string; label: string; meta: string; eur: number }
export interface CallLog { id: string; date: string; who: string; kind: 'team' | 'client'; user: string; key: string; model: string; tokens: number; eur: number }
export type InvoiceStatus = 'open' | 'due' | 'paid';
export interface Invoice { id: string; month: string; detail: string; status: InvoiceStatus; eur: number }
export type KeyStatus = 'active' | 'inactive' | 'warning';
export interface ApiKey { id: string; initial: string; name: string; meta: string; status: KeyStatus; label: string }
export interface NewKeyInput { provider: string; name: string; secret: string; owner: string; budgetEur: number | null; alertAt80: boolean }
export interface Session { email: string }
