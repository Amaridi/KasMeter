import type { ApiClient } from './client';
import type { Invoice, KaspaStatus, ModelPrice, Stats, Trace } from '@/types/models';

/** Données factices conformes au contrat (mêmes valeurs que src/common/mocks.ts côté back). */
const delay = <T,>(v: T, signal?: AbortSignal): Promise<T> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const t = setTimeout(() => resolve(v), 150);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
  });

const TX = '8b47c2a0f30595b840ddfaee241e17ed9f684847395f82196b3878d11d50dff8';
const EMPREINTE = '2cb4b1431b84ec15d35ed83bb927e27e8967d75f4bcd9cc4b25c8d879ae23e18';
const status: KaspaStatus = { mode: 'SIMULATION', network: 'testnet-10', address: 'kaspatest:qpfl8a…c8', balanceKas: '42.5', lastError: null };
const trace: Trace = {
  txHash: TX, explorerUrl: `https://explorer-tn10.kaspa.org/txs/${TX}`, empreinte: EMPREINTE, empreinteMeta: '9f01d1c6…',
  collaborateur: 'alice', equipe: 'juridique', client: 'Boulangerie Martin', dossier: 'DOS-2026-042',
  modele: 'anthropic/claude-sonnet-5.5', cout: 0.0043, coutEstimeAuto: true, feesKas: 0.0002, statut: 'SIMULE', timestamp: '2026-11-28T14:02:11.000Z',
};
const stats: Stats = {
  kaspa: status, totalAppels: 12, totalCout: 3.42, txOnChain: 12, fraisReseauKas: 0.0024,
  equipes: [
    { equipe: 'juridique', budget: 50, consomme: 2.1, reste: 47.9, appels: 7 },
    { equipe: 'compta', budget: 30, consomme: 1.02, reste: 28.98, appels: 4 },
    { equipe: 'conseil', budget: 20, consomme: 0.3, reste: 19.7, appels: 1 },
  ],
  parClient: [{ nom: 'Garage Dupont', appels: 7, cout: 2.22 }, { nom: 'Boulangerie Martin', appels: 5, cout: 1.2 }],
  parModele: [{ nom: 'anthropic/claude-sonnet-5.5', appels: 12, cout: 3.42 }],
  parCollaborateur: [{ nom: 'alice', appels: 7, cout: 2.1 }, { nom: 'bob', appels: 5, cout: 1.32 }],
};
const models: ModelPrice[] = [
  { id: 'anthropic/claude-sonnet-5.5', name: 'Anthropic: Claude Sonnet 5.5', provider: 'anthropic', contextLength: 1_000_000, inputPerMTok: 2.58, outputPerMTok: 12.9, coutAppelType: 0.009 },
];
const invoice = (client: string): Invoice => ({
  client, emiseLe: new Date().toISOString(), nbAppels: 1, totalEur: trace.cout, fraisReseauKas: trace.feesKas,
  lignes: [{ timestamp: trace.timestamp, dossier: trace.dossier, collaborateur: trace.collaborateur, modele: trace.modele, cout: trace.cout, txHash: TX, explorerUrl: trace.explorerUrl, statut: trace.statut }],
});

export const mockClient: ApiClient = {
  login: (email) => delay({ email }),
  getStatus: (s) => delay(status, s),
  getStats: (s) => delay(stats, s),
  getTraces: (s) => delay([trace], s),
  getAudit: (dossier, s) => delay([{ ...trace, dossier }], s),
  getModels: (s) => delay(models, s),
  getInvoice: (client, s) => delay(invoice(client), s),
  traceCall: (i) => delay({ txHash: TX, explorerUrl: trace.explorerUrl, empreinte: EMPREINTE, cout: i.coutEstime ?? 0.0043, statut: 'SIMULE', timestamp: new Date().toISOString() }),
  setBudget: (equipe, montant) => {
    const t = stats.equipes.find((e) => e.equipe === equipe);
    if (t) { t.budget = montant; t.reste = Math.max(0, montant - t.consomme); }
    return delay(stats.equipes.map(({ appels: _appels, ...b }) => b));
  },
  verify: (txHash, prompt) => delay({ valide: prompt.length > 0, empreinte: EMPREINTE, empreinteOnChain: EMPREINTE, acceptee: true, explorerUrl: `https://explorer-tn10.kaspa.org/txs/${txHash}` }),
};
