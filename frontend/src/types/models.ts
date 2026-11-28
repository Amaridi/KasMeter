/**
 * Types du contrat d'API — miroir exact de docs/plan.md, section 3.
 * Toute modification ici doit correspondre à une modification du back (et du plan).
 */
export type KaspaMode = 'LIVE' | 'SIMULATION';
export interface KaspaStatus {
  mode: KaspaMode; network: string; address: string | null; node?: string | null;
  balanceKas: string | null; pendingKas?: string | null; lastError: string | null;
}

export type TraceStatut = 'ENREGISTRE' | 'SIMULE';
/** Pièce jointe : seule l'empreinte SHA-256 (calculée dans le navigateur) part vers le back. */
export interface DocumentRef { nom: string; sha256: string }
export interface Trace {
  txHash: string; explorerUrl: string; empreinte: string; empreinteMeta: string;
  collaborateur: string; equipe: string; client: string; dossier: string; modele: string;
  cout: number; coutEstimeAuto: boolean; feesKas: number; statut: TraceStatut; timestamp: string;
  documents?: DocumentRef[];
}

export interface AiCallInput {
  collaborateur: string; equipe: string; client: string; dossier: string; modele: string;
  prompt: string; coutEstime?: number; documents?: DocumentRef[];
}
export interface AiCallResult { txHash: string; explorerUrl: string; empreinte: string; cout: number; statut: TraceStatut; timestamp: string }

export interface TeamStats { equipe: string; budget: number; consomme: number; reste: number; appels: number }
/** Réponse de PUT /budget/:equipe : même forme que `Stats.equipes`, sans `appels`. */
export type TeamBudget = Omit<TeamStats, 'appels'>;
export interface GroupStats { nom: string; appels: number; cout: number }
export interface Stats {
  kaspa: KaspaStatus; totalAppels: number; totalCout: number; txOnChain: number; fraisReseauKas: number;
  equipes: TeamStats[]; parClient: GroupStats[]; parModele: GroupStats[]; parCollaborateur: GroupStats[];
}

export interface ModelPrice {
  id: string; name: string; provider: string; contextLength: number;
  inputPerMTok: number; outputPerMTok: number; coutAppelType: number;
}

export interface InvoiceLine {
  timestamp: string; dossier: string; collaborateur: string; modele: string; cout: number;
  txHash: string; explorerUrl: string; statut: TraceStatut;
}
export interface Invoice { client: string; emiseLe: string; nbAppels: number; totalEur: number; fraisReseauKas: number; lignes: InvoiceLine[] }

export interface VerifyResult {
  valide: boolean; empreinte: string; empreinteOnChain?: string | null; acceptee?: boolean;
  explorerUrl?: string; raison?: string;
}

/** Session locale uniquement : pas d'authentification côté back (hors scope du MVP). */
export interface Session { email: string }

/** GET /verify/trace/:txHash : métadonnées stockées recalculées vs payload on-chain (`m`). */
export interface TraceIntegrity {
  txHash: string; integre: boolean; source: 'chain' | 'local';
  empreinteMetaRecalculee: string; empreinteMetaOnChain: string | null; raison?: string; explorerUrl: string;
}
/** GET /verify/invoice/:client. */
export interface InvoiceIntegrity {
  client: string; integre: boolean; nbLignes: number; nbAlterees: number;
  lignes: { txHash: string; integre: boolean; raison?: string }[];
}
/** GET /documents/:sha256 : recherche des reçus associés à une empreinte. */
export interface DocumentTrace {
  txHash: string; explorerUrl: string; timestamp: string; collaborateur: string;
  client: string; dossier: string; modele: string; statut: TraceStatut;
}
export interface DocumentLookup { sha256: string; trouve: boolean; traces: DocumentTrace[] }
