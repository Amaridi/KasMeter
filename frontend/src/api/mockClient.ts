import type { ApiClient } from './client';
import { ApiError } from './httpClient';
import type { DocumentLookup, GroupStats, Invoice, InvoiceIntegrity, KaspaStatus, ModelPrice, Stats, Trace, TraceIntegrity } from '@/types/models';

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
/** « m » on-chain : empreinte des métadonnées figée à l'envoi, comme le payload Kaspa. */
const onChainMeta = new Map<string, string>();
const metaOf = (t: Trace) => sha256(JSON.stringify({ collaborateur: t.collaborateur, equipe: t.equipe, client: t.client, dossier: t.dossier, modele: t.modele, cout: t.cout, timestamp: t.timestamp, ...(t.documents && { documents: t.documents }) }));
const seeded = metaOf(trace).then((m) => { onChainMeta.set(trace.txHash, m); });
const checkTrace = async (t: Trace): Promise<TraceIntegrity> => {
  await seeded;
  const recalculee = await metaOf(t);
  const enChaine = onChainMeta.get(t.txHash) ?? null;
  const integre = recalculee === enChaine;
  return { txHash: t.txHash, integre, source: 'local', empreinteMetaRecalculee: recalculee, empreinteMetaOnChain: enChaine, explorerUrl: t.explorerUrl, ...(integre ? {} : { raison: "La trace stockée ne correspond plus à l'empreinte enregistrée à sa création : log modifié après coup" }) };
};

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
    const t: Trace = { txHash, explorerUrl, empreinte, empreinteMeta: '', collaborateur: i.collaborateur, equipe: i.equipe, client: i.client, dossier: i.dossier, modele: i.modele, cout, coutEstimeAuto: i.coutEstime === undefined, feesKas: 0.0002, statut: 'SIMULE', timestamp, ...(i.documents?.length && { documents: i.documents }) };
    t.empreinteMeta = await metaOf(t);
    onChainMeta.set(txHash, t.empreinteMeta);
    record(t);
    return delay({ txHash, explorerUrl, empreinte, cout, statut: 'SIMULE', timestamp });
  },
  setBudget: (equipe, montant) => {
    // Remplacement immuable : les cartes mémoïsées du front voient le changement.
    stats = { ...stats, equipes: stats.equipes.map((e) => (e.equipe === equipe ? { ...e, budget: montant, reste: Math.max(0, montant - e.consomme) } : e)) };
    return delay(stats.equipes.map(({ appels: _appels, ...b }) => b));
  },
  verifyTrace: async (txHash) => {
    const t = traces.find((x) => x.txHash === txHash);
    if (!t) throw new ApiError(404, `Trace inconnue : ${txHash}`);
    return delay(await checkTrace(t));
  },
  verifyInvoice: async (client) => {
    const checks = await Promise.all(traces.filter((t) => t.client === client).map(checkTrace));
    const lignes = checks.map(({ txHash, integre, raison }) => (integre ? { txHash, integre } : { txHash, integre, raison }));
    const nbAlterees = lignes.filter((l) => !l.integre).length;
    const r: InvoiceIntegrity = { client, integre: nbAlterees === 0, nbLignes: lignes.length, nbAlterees, lignes };
    return delay(r);
  },
  tamper: async (txHash, cout) => {
    const t = traces.find((x) => x.txHash === txHash);
    if (!t) throw new ApiError(404, `Trace inconnue : ${txHash}`);
    const altered = { ...t, cout };
    traces = traces.map((x) => (x.txHash === txHash ? altered : x)); // la « blockchain » (onChainMeta) n'est pas touchée
    return delay(altered);
  },
  getDocument: (sha256, s) => {
    const mine = traces.filter((t) => t.documents?.some((d) => d.sha256 === sha256.toLowerCase()));
    const r: DocumentLookup = { sha256: sha256.toLowerCase(), trouve: mine.length > 0, traces: mine.map(({ txHash, explorerUrl, timestamp, collaborateur, client, dossier, modele, statut }) => ({ txHash, explorerUrl, timestamp, collaborateur, client, dossier, modele, statut })) };
    return delay(r, s);
  },
  verify: async (txHash, prompt) => {
    const empreinte = await sha256(prompt);
    const onChainHash = onChain.get(txHash);
    if (!onChainHash) return delay({ valide: false, raison: 'Transaction introuvable sur le réseau (mock : seules les traces de cette session existent)', empreinte });
    return delay({ valide: onChainHash === empreinte, empreinte, empreinteOnChain: onChainHash, acceptee: true, explorerUrl: `https://explorer-tn10.kaspa.org/txs/${txHash}` });
  },
};
