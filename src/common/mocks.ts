/**
 * Réponses factices conformes au contrat d'API (docs/plan.md, section 3).
 * Utilisées tant que les PR B2–B4 n'ont pas remplacé l'implémentation réelle.
 * À supprimer quand plus aucun service ne les importe.
 */
const TX = '8b47c2a0f30595b840ddfaee241e17ed9f684847395f82196b3878d11d50dff8';
const EMPREINTE = '2cb4b1431b84ec15d35ed83bb927e27e8967d75f4bcd9cc4b25c8d879ae23e18';
const EXPLORER = 'https://explorer-tn10.kaspa.org/txs/';

/** Plus utilisé par KaspaService (réel depuis B2) ; gardé pour MOCK_STATS. */
export const MOCK_STATUS = {
  mode: 'SIMULATION',
  network: 'testnet-10',
  address: 'kaspatest:qpfl8axksl0medfmtdl25ghnznuygkjtfcy69ahcfc9c4dy0kw7qqa9ce2uc8',
  node: null,
  balanceKas: '42.5',
  pendingKas: '0',
  lastError: null,
};

export const MOCK_TRACE = {
  txHash: TX,
  explorerUrl: EXPLORER + TX,
  empreinte: EMPREINTE,
  empreinteMeta: '9f01d1c6a3b0e4f7a8c2d5e6f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8',
  collaborateur: 'alice',
  equipe: 'juridique',
  client: 'Boulangerie Martin',
  dossier: 'DOS-2026-042',
  modele: 'anthropic/claude-sonnet-5.5',
  cout: 0.0043,
  coutEstimeAuto: true,
  feesKas: 0.0002,
  statut: 'SIMULE',
  timestamp: '2026-11-28T14:02:11.000Z',
};

export const MOCK_STATS = {
  kaspa: MOCK_STATUS,
  totalAppels: 12,
  totalCout: 3.42,
  txOnChain: 12,
  fraisReseauKas: 0.0024,
  equipes: [
    { equipe: 'juridique', budget: 50, consomme: 2.1, reste: 47.9, appels: 7 },
    { equipe: 'compta', budget: 30, consomme: 1.02, reste: 28.98, appels: 4 },
    { equipe: 'conseil', budget: 20, consomme: 0.3, reste: 19.7, appels: 1 },
  ],
  parClient: [
    { nom: 'Boulangerie Martin', appels: 5, cout: 1.2 },
    { nom: 'Garage Dupont', appels: 7, cout: 2.22 },
  ],
  parModele: [{ nom: 'anthropic/claude-sonnet-5.5', appels: 12, cout: 3.42 }],
  parCollaborateur: [
    { nom: 'alice', appels: 7, cout: 2.1 },
    { nom: 'bob', appels: 5, cout: 1.32 },
  ],
};

export const MOCK_MODELS = [
  {
    id: 'anthropic/claude-sonnet-5.5',
    name: 'Anthropic: Claude Sonnet 5.5',
    provider: 'anthropic',
    contextLength: 1000000,
    inputPerMTok: 2.58,
    outputPerMTok: 12.9,
    coutAppelType: 0.009,
  },
];
