import type { ApiClient } from './client';
import { ApiError } from './httpClient';
import type { GroupStats, Invoice, KaspaStatus, ModelPrice, Stats, Trace } from '@/types/models';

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
let traces: Trace[] = [];
const trace: Trace = {
  txHash: TX, explorerUrl: `https://explorer-tn10.kaspa.org/txs/${TX}`, empreinte: EMPREINTE, empreinteMeta: '9f01d1c6…',
  collaborateur: 'alice', equipe: 'juridique', client: 'Boulangerie Martin', dossier: 'DOS-2026-042',
  modele: 'anthropic/claude-sonnet-5.5', cout: 0.0043, coutEstimeAuto: true, feesKas: 0.0002, statut: 'SIMULE', timestamp: new Date(Date.now() - 3_600_000).toISOString(),
};
let stats: Stats = {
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
traces = [trace];
const models: ModelPrice[] = [
  { id: 'anthropic/claude-sonnet-5.5', name: 'Anthropic: Claude Sonnet 5.5', provider: 'anthropic', contextLength: 1_000_000, inputPerMTok: 2.58, outputPerMTok: 12.9, coutAppelType: 0.009 },
];
const invoice = (client: string): Invoice => {
  const mine = traces.filter((t) => t.client === client);
  return {
    client, emiseLe: new Date().toISOString(), nbAppels: mine.length, totalEur: mine.reduce((n, t) => n + t.cout, 0), fraisReseauKas: mine.reduce((n, t) => n + t.feesKas, 0),
    lignes: mine.map((t) => ({ timestamp: t.timestamp, dossier: t.dossier, collaborateur: t.collaborateur, modele: t.modele, cout: t.cout, txHash: t.txHash, explorerUrl: t.explorerUrl, statut: t.statut })),
  };
};

const addTo = (list: GroupStats[], nom: string, cout: number): GroupStats[] => {
  const next = list.some((g) => g.nom === nom) ? list.map((g) => (g.nom === nom ? { ...g, appels: g.appels + 1, cout: g.cout + cout } : g)) : [...list, { nom, appels: 1, cout }];
  return next.sort((a, b) => b.cout - a.cout);
};
/** Enregistre une trace dans la liste et les agrégats, comme le fera TraceService côté back. */
function record(t: Trace) {
  traces = [t, ...traces];
  stats = {
    ...stats, totalAppels: stats.totalAppels + 1, totalCout: stats.totalCout + t.cout, txOnChain: stats.txOnChain + 1, fraisReseauKas: stats.fraisReseauKas + t.feesKas,
    equipes: stats.equipes.map((e) => (e.equipe === t.equipe ? { ...e, consomme: e.consomme + t.cout, reste: e.reste - t.cout, appels: e.appels + 1 } : e)),
    parClient: addTo(stats.parClient, t.client, t.cout), parModele: addTo(stats.parModele, t.modele, t.cout), parCollaborateur: addTo(stats.parCollaborateur, t.collaborateur, t.cout),
  };
}

const sha256 = async (text: string): Promise<string> =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Transactions « on-chain » du mock : txHash → empreinte réellement calculée à l'envoi. */
const onChain = new Map<string, string>();

export const mockClient: ApiClient = {
  login: (email) => delay({ email }),
  getStatus: (s) => delay(status, s),
  getStats: (s) => delay(stats, s),
  getTraces: (s) => delay(traces, s),
  getAudit: (dossier, s) => delay(traces.filter((t) => t.dossier === dossier), s),
  getModels: (s) => delay(models, s),
  getInvoice: (client, s) => delay(invoice(client), s),
  traceCall: async (i) => {
    const cout = i.coutEstime ?? 0.0043;
    const team = stats.equipes.find((e) => e.equipe === i.equipe);
    if (team && cout > team.reste) throw new ApiError(403, `Budget dépassé pour l'équipe ${i.equipe} (covenant simulé)`);
    const empreinte = await sha256(i.prompt);
    const txHash = await sha256(`${empreinte}${Date.now()}`);
    onChain.set(txHash, empreinte);
    const timestamp = new Date().toISOString();
    const explorerUrl = `https://explorer-tn10.kaspa.org/txs/${txHash}`;
    record({ txHash, explorerUrl, empreinte, empreinteMeta: await sha256(`${i.collaborateur}${i.dossier}${timestamp}`), collaborateur: i.collaborateur, equipe: i.equipe, client: i.client, dossier: i.dossier, modele: i.modele, cout, coutEstimeAuto: i.coutEstime === undefined, feesKas: 0.0002, statut: 'SIMULE', timestamp });
    return delay({ txHash, explorerUrl, empreinte, cout, statut: 'SIMULE', timestamp });
  },
  setBudget: (equipe, montant) => {
    // Remplacement immuable : les cartes mémoïsées du front voient le changement.
    stats = { ...stats, equipes: stats.equipes.map((e) => (e.equipe === equipe ? { ...e, budget: montant, reste: Math.max(0, montant - e.consomme) } : e)) };
    return delay(stats.equipes.map(({ appels: _appels, ...b }) => b));
  },
  verify: async (txHash, prompt) => {
    const empreinte = await sha256(prompt);
    const onChainHash = onChain.get(txHash);
    if (!onChainHash) return delay({ valide: false, raison: 'Transaction introuvable sur le réseau (mock : seules les traces de cette session existent)', empreinte });
    return delay({ valide: onChainHash === empreinte, empreinte, empreinteOnChain: onChainHash, acceptee: true, explorerUrl: `https://explorer-tn10.kaspa.org/txs/${txHash}` });
  },
};
