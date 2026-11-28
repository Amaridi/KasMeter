import { Injectable, NotFoundException } from '@nestjs/common';
import { KaspaService } from '../kaspa/kaspa.service';
import { TraceRecord, TraceService, metaOf } from './trace.service';

export interface TraceIntegrity {
  txHash: string;
  integre: boolean;
  source: 'chain' | 'local';
  empreinteMetaRecalculee: string;
  empreinteMetaOnChain: string | null;
  raison?: string;
  explorerUrl: string;
}

const RETRIES = 5;
const RETRY_DELAY_MS = 2000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Injectable()
export class IntegrityService {
  constructor(private readonly trace: TraceService, private readonly kaspa: KaspaService) {}

  /** Recalcule l'empreinte des métadonnées depuis la trace stockée et la compare à `m` (on-chain, ou locale si SIMULE). */
  async verifyTrace(txHash: string): Promise<TraceIntegrity> {
    const record = this.trace.find(txHash);
    if (!record) throw new NotFoundException(`Trace inconnue : ${txHash}`);
    return this.check(record);
  }

  async verifyInvoice(client: string) {
    const records = this.trace.all().filter((r) => r.client === client);
    const results = await Promise.all(records.map((r) => this.check(r)));
    const lignes = results.map(({ txHash, integre, raison }) => (integre ? { txHash, integre } : { txHash, integre, raison }));
    const nbAlterees = lignes.filter((l) => !l.integre).length;
    return { client, integre: nbAlterees === 0, nbLignes: lignes.length, nbAlterees, lignes };
  }

  private async check(record: TraceRecord): Promise<TraceIntegrity> {
    const recalculee = this.trace.computeHash(JSON.stringify(metaOf(record)));
    const base = { txHash: record.txHash, empreinteMetaRecalculee: recalculee, explorerUrl: record.explorerUrl };

    if (record.statut === 'SIMULE') {
      const integre = recalculee === record.empreinteMeta;
      return {
        ...base,
        integre,
        source: 'local',
        empreinteMetaOnChain: record.empreinteMeta,
        ...(integre ? {} : { raison: "La trace stockée ne correspond plus à l'empreinte enregistrée à sa création : log modifié après coup" }),
      };
    }

    const onChain = await this.fetchMeta(record.txHash);
    if (onChain === undefined) {
      return { ...base, integre: false, source: 'chain', empreinteMetaOnChain: null, raison: 'Transaction introuvable sur le réseau' };
    }
    if (onChain === null) {
      return { ...base, integre: false, source: 'chain', empreinteMetaOnChain: null, raison: 'Payload on-chain absent ou non KasTrace' };
    }
    const integre = onChain === recalculee;
    return {
      ...base,
      integre,
      source: 'chain',
      empreinteMetaOnChain: onChain,
      ...(integre ? {} : { raison: 'La trace stockée ne correspond plus à la transaction Kaspa : log modifié après coup' }),
    };
  }

  /** `m` du payload on-chain ; undefined si tx introuvable (après 5 essais espacés de 2 s), null si payload non KasTrace. */
  private async fetchMeta(txHash: string): Promise<string | null | undefined> {
    for (let i = 0; i < RETRIES; i++) {
      const tx = await this.kaspa.fetchTransaction(txHash).catch(() => null);
      if (tx) {
        try {
          const p = JSON.parse(Buffer.from(tx.payload, 'hex').toString('utf8'));
          return p?.app === 'kastrace' && typeof p.m === 'string' ? p.m : null;
        } catch {
          return null;
        }
      }
      if (i < RETRIES - 1) await sleep(RETRY_DELAY_MS);
    }
    return undefined;
  }
}
