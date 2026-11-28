import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createHash } from 'crypto';
import { KaspaService } from '../kaspa/kaspa.service';
import { BudgetService } from '../budget/budget.service';
import { ModelsService } from '../models/models.service';
import { AiCallDto } from './dto/ai-call.dto';

export interface TraceRecord {
  txHash: string;
  explorerUrl: string;
  empreinte: string; // SHA-256 du prompt
  empreinteMeta: string; // SHA-256 des métadonnées (collaborateur, dossier, modèle, coût, date)
  collaborateur: string;
  equipe: string;
  client: string;
  dossier: string;
  modele: string;
  cout: number;
  coutEstimeAuto: boolean;
  feesKas: number;
  statut: 'ENREGISTRE' | 'SIMULE';
  timestamp: string;
  documents?: { nom: string; sha256: string }[]; // empreintes des fichiers envoyés (B6)
}

/**
 * Métadonnées hachées dans `m` (payload on-chain). Source UNIQUE : traceCall et la vérification d'intégrité (B5)
 * doivent passer par elle, sinon les empreintes divergent. `documents` n'entre que s'il est présent.
 */
export function metaOf(r: Pick<TraceRecord, 'collaborateur' | 'equipe' | 'client' | 'dossier' | 'modele' | 'cout' | 'timestamp' | 'documents'>) {
  const meta: Record<string, unknown> = { collaborateur: r.collaborateur, equipe: r.equipe, client: r.client, dossier: r.dossier, modele: r.modele, cout: r.cout, timestamp: r.timestamp };
  if (r.documents?.length) meta.documents = r.documents.map((d) => d.sha256);
  return meta;
}

@Injectable()
export class TraceService {
  private readonly records: TraceRecord[] = [];

  constructor(
    private readonly kaspa: KaspaService,
    private readonly budget: BudgetService,
    private readonly models: ModelsService,
  ) {}

  computeHash(data: string) {
    return createHash('sha256').update(data, 'utf8').digest('hex');
  }

  /** Payload on-chain : uniquement des empreintes, jamais de donnée en clair. */
  buildPayload(empreinte: string, empreinteMeta: string, documents?: { sha256: string }[]) {
    const payload: Record<string, unknown> = { app: 'kastrace', v: 1, p: empreinte, m: empreinteMeta };
    if (documents?.length) payload.d = documents.map((d) => d.sha256);
    return Buffer.from(JSON.stringify(payload), 'utf8');
  }

  async traceCall(dto: AiCallDto): Promise<TraceRecord> {
    let cout = dto.coutEstime;
    const auto = cout === undefined;
    if (auto) {
      const est = await this.models.estimate(dto.modele, dto.prompt);
      if (est === null) throw new BadRequestException(`Modèle inconnu "${dto.modele}" : fournir coutEstime`);
      cout = est;
    }
    this.budget.checkBudget(dto.equipe, cout!);

    const timestamp = new Date().toISOString();
    const empreinte = this.computeHash(dto.prompt);
    const documents = dto.documents?.length ? dto.documents.map(({ nom, sha256 }) => ({ nom, sha256 })) : undefined;
    const meta = { collaborateur: dto.collaborateur, equipe: dto.equipe, client: dto.client, dossier: dto.dossier, modele: dto.modele, cout: cout!, timestamp, ...(documents && { documents }) };
    const empreinteMeta = this.computeHash(JSON.stringify(metaOf(meta)));

    const tx = await this.kaspa
      .sendTraceTransaction(this.buildPayload(empreinte, empreinteMeta, documents))
      .catch((e) => {
        throw new ServiceUnavailableException(`Transaction Kaspa refusée : ${e?.message ?? e}`);
      });
    this.budget.consume(dto.equipe, cout!);

    const record: TraceRecord = {
      txHash: tx.txHash,
      explorerUrl: this.kaspa.txUrl(tx.txHash),
      empreinte,
      empreinteMeta,
      ...meta,
      cout: cout!,
      coutEstimeAuto: auto,
      feesKas: Number(tx.feesSompi) / 1e8,
      statut: tx.simulated ? 'SIMULE' : 'ENREGISTRE',
    };
    this.records.unshift(record);
    return record;
  }

  all() {
    return this.records;
  }

  byDossier(dossier: string) {
    return this.records.filter((r) => r.dossier === dossier);
  }

  /** « Ce document a-t-il été envoyé à une IA ? » : traces dont une pièce jointe a cette empreinte. */
  byDocument(sha256: string) {
    const h = sha256.toLowerCase();
    const traces = this.records
      .filter((r) => r.documents?.some((d) => d.sha256 === h))
      .map(({ txHash, explorerUrl, timestamp, collaborateur, client, dossier, modele, statut }) => ({
        txHash, explorerUrl, timestamp, collaborateur, client, dossier, modele, statut,
      }));
    return { sha256: h, trouve: traces.length > 0, traces };
  }

  invoice(client: string) {
    const lignes = this.records.filter((r) => r.client === client);
    return {
      client,
      emiseLe: new Date().toISOString(),
      nbAppels: lignes.length,
      totalEur: lignes.reduce((s, r) => s + r.cout, 0),
      fraisReseauKas: lignes.reduce((s, r) => s + r.feesKas, 0),
      lignes: lignes.map(({ timestamp, dossier, collaborateur, modele, cout, txHash, explorerUrl, statut }) => ({
        timestamp, dossier, collaborateur, modele, cout, txHash, explorerUrl, statut,
      })),
    };
  }

  stats() {
    const group = (key: keyof TraceRecord) => {
      const m = new Map<string, { appels: number; cout: number }>();
      for (const r of this.records) {
        const k = String(r[key]);
        const g = m.get(k) ?? { appels: 0, cout: 0 };
        g.appels++;
        g.cout += r.cout;
        m.set(k, g);
      }
      return [...m].map(([nom, g]) => ({ nom, ...g })).sort((a, b) => b.cout - a.cout);
    };
    return {
      kaspa: this.kaspa.status(),
      totalAppels: this.records.length,
      totalCout: this.records.reduce((s, r) => s + r.cout, 0),
      txOnChain: this.records.filter((r) => r.statut === 'ENREGISTRE').length,
      fraisReseauKas: this.records.reduce((s, r) => s + r.feesKas, 0),
      equipes: this.budget.teams().map((t) => ({ ...t, appels: this.records.filter((r) => r.equipe === t.equipe).length })),
      parModele: group('modele'),
      parClient: group('client'),
      parCollaborateur: group('collaborateur'),
    };
  }

  /** Vérification indépendante : relit la transaction via l'API publique Kaspa. */
  async verify(txHash: string, prompt: string) {
    const empreinte = this.computeHash(prompt);
    const tx = await this.kaspa.fetchTransaction(txHash);
    if (!tx) return { valide: false, raison: 'Transaction introuvable sur le réseau', empreinte };
    let onChain: any = null;
    try {
      onChain = JSON.parse(Buffer.from(tx.payload, 'hex').toString('utf8'));
    } catch {
      /* payload non KasTrace */
    }
    const valide = onChain?.app === 'kastrace' && onChain.p === empreinte;
    return { valide, empreinte, empreinteOnChain: onChain?.p ?? null, acceptee: tx.accepted, explorerUrl: this.kaspa.txUrl(txHash) };
  }

  find(txHash: string) {
    return this.records.find((r) => r.txHash === txHash);
  }

  /** Démo B5 : modifie le coût stocké, sans toucher à empreinteMeta ni à la blockchain. */
  tamper(txHash: string, cout: number) {
    const r = this.find(txHash);
    if (r) r.cout = cout;
    return r;
  }
}
