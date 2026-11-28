import type { ApiClient } from './client';
import type { ApiKey, CallLog, Invoice, ModelPrice, Team, Transaction } from '@/types/models';

const delay = <T,>(v: T, signal?: AbortSignal): Promise<T> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const t = setTimeout(() => resolve(v), 150);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
  });

const teams: Team[] = [
  { id: 'produit', name: 'Produit', eur: 1012, tokens: 14.1e6, members: '32 pers.', budgetPct: 72, color: '#0B1B3F' },
  { id: 'support', name: 'Support', eur: 846, tokens: 11.8e6, members: '18 pers.', budgetPct: 92, color: '#2952E3' },
  { id: 'data', name: 'Data', eur: 702, tokens: 9.6e6, members: '12 pers.', budgetPct: 54, color: '#6D8DF5' },
  { id: 'marketing', name: 'Marketing', eur: 488, tokens: 6.9e6, members: '21 pers.', budgetPct: 41, color: '#A9BCFA' },
  { id: 'clients', name: 'Clients', eur: 364, tokens: 5.8e6, members: '43 comptes', budgetPct: 30, color: '#D6DFFD' },
];
const models: ModelPrice[] = [
  { id: 'a', name: 'Modèle A', provider: 'Fournisseur 1', inputEur: 2.5, outputEur: 10, openRouterDeltaPct: -8, benchmark: 88, latencyS: 0.6, usedByUs: true },
  { id: 'a-mini', name: 'Modèle A mini', provider: 'Fournisseur 1', inputEur: 0.15, outputEur: 0.6, openRouterDeltaPct: 0, benchmark: 74, latencyS: 0.3, usedByUs: true },
  { id: 'b', name: 'Modèle B', provider: 'Fournisseur 2', inputEur: 3, outputEur: 15, openRouterDeltaPct: -5, benchmark: 91, latencyS: 0.8, usedByUs: true },
  { id: 'b-fast', name: 'Modèle B rapide', provider: 'Fournisseur 2', inputEur: 0.8, outputEur: 4, openRouterDeltaPct: 0, benchmark: 70, latencyS: 0.4, usedByUs: false },
  { id: 'c', name: 'Modèle C', provider: 'Fournisseur 3', inputEur: 1.25, outputEur: 5, openRouterDeltaPct: -12, benchmark: 85, latencyS: 0.7, usedByUs: true },
  { id: 'd', name: 'Modèle D (open)', provider: 'Fournisseur 4', inputEur: 0.2, outputEur: 0.6, openRouterDeltaPct: -30, benchmark: 72, latencyS: 0.5, usedByUs: false },
];
const transactions: Transaction[] = [
  { id: '1', initial: 'S', label: 'Assistant support · Modèle A', meta: 'Équipe Support · 3 412 tokens · 12:04:51', eur: 0.0213 },
  { id: '2', initial: 'C', label: 'Client Acme · Modèle C', meta: 'Clé cli_acme · 1 080 tokens · 12:04:47', eur: 0.0041 },
  { id: '3', initial: 'D', label: 'Analyses SQL · Modèle B', meta: 'Équipe Data · 8 920 tokens · 12:04:30', eur: 0.0876 },
  { id: '4', initial: 'P', label: 'Recherche interne · Modèle A mini', meta: 'Équipe Produit · 640 tokens · 12:04:22', eur: 0.0003 },
  { id: '5', initial: 'M', label: 'Rédaction · Modèle D', meta: 'Équipe Marketing · 2 210 tokens · 12:04:09', eur: 0.0009 },
];
const logs: CallLog[] = ([
  ['28 nov. 12:04', 'Support', 'team', 'l.martin', 'sk-…a91f', 'Modèle A', 3412, 0.0213],
  ['28 nov. 12:04', 'Client Acme', 'client', 'api', 'cli-…7c2e', 'Modèle C', 1080, 0.0041],
  ['28 nov. 12:04', 'Data', 'team', 'n.roux', 'sk-…44b0', 'Modèle B', 8920, 0.0876],
  ['28 nov. 12:03', 'Produit', 'team', 'c.dubois', 'sk-…0d13', 'Modèle A mini', 640, 0.0003],
  ['28 nov. 12:03', 'Client Nova', 'client', 'api', 'cli-…e810', 'Modèle D', 5300, 0.0021],
  ['28 nov. 12:02', 'Marketing', 'team', 's.petit', 'sk-…92aa', 'Modèle D', 2210, 0.0009],
  ['28 nov. 12:02', 'Support', 'team', 'a.bernard', 'sk-…a91f', 'Modèle A', 4015, 0.0251],
] as const).map(([date, who, kind, user, key, model, tokens, eur], i) => ({ id: String(i), date, who, kind, user, key, model, tokens, eur }));
const invoices: Invoice[] = [
  { id: '2026-11', month: 'Novembre 2026', detail: 'En cours · 4 fournisseurs', status: 'open', eur: 3412.8 },
  { id: '2026-10', month: 'Octobre 2026', detail: '4 fournisseurs · 12 clients refacturés', status: 'due', eur: 3047.15 },
  { id: '2026-09', month: 'Septembre 2026', detail: '3 fournisseurs · 10 clients refacturés', status: 'paid', eur: 2811.6 },
  { id: '2026-08', month: 'Août 2026', detail: '3 fournisseurs · 9 clients refacturés', status: 'paid', eur: 2390.02 },
];
const keys: ApiKey[] = [
  { id: '1', initial: 'S', name: 'Assistant support', meta: 'Fournisseur 1 · sk-…a91f · Support', status: 'warning', label: '92 %' },
  { id: '2', initial: 'P', name: 'Recherche interne', meta: 'Fournisseur 1 · sk-…0d13 · Produit', status: 'active', label: 'Active' },
  { id: '3', initial: 'D', name: 'Analyses SQL', meta: 'Fournisseur 2 · sk-…44b0 · Data', status: 'active', label: 'Active' },
  { id: '4', initial: 'A', name: 'Client Acme', meta: 'OpenRouter · cli-…7c2e · Client', status: 'active', label: 'Active' },
  { id: '5', initial: 'X', name: 'Ancien script', meta: 'Fournisseur 3 · sk-…11fe · Data', status: 'inactive', label: 'Inactive' },
];

export const mockClient: ApiClient = {
  login: (email) => delay({ email }),
  getDashboard: (s) => delay({
    month: 'Novembre 2026', user: 'Baptiste', spendEur: 3412.8, tokens: 48.2e6, deltaPct: 12,
    budgetEur: 5300, consumedPct: 64, forecastEur: 4980, teams,
    dailyUsage: [52, 58, 55, 61, 40, 30, 63, 68, 72, 70, 76, 38, 34, 80, 84, 79, 88, 90, 46, 74],
  }, s),
  getPrices: (s) => delay({
    summary: { avgCostPerRequest: 0.0031, requests: 1.1e6, savingEur: 640, topModel: 'Modèle A', topModelPct: 41 },
    models, transactions,
  }, s),
  getCallLogs: (s) => delay(logs, s),
  getInvoices: (s) => delay(invoices, s),
  getKeys: (s) => delay(keys, s),
  addKey: (i) => delay({ id: crypto.randomUUID?.() ?? String(Date.now()), initial: (i.name[0] ?? '?').toUpperCase(), name: i.name,
    meta: `${i.provider} · ${i.owner}`, status: 'active', label: 'Active' } as ApiKey),
};
