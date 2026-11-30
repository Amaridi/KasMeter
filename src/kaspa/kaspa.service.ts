import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createHash } from 'crypto';
import { w3cwebsocket } from 'websocket';
import * as kaspa from 'kaspa-wasm';

// Le SDK WASM a besoin d'un WebSocket global sous Node.js
(globalThis as any).WebSocket = w3cwebsocket;

export interface TraceTxResult {
  txHash: string;
  feesSompi: string;
  simulated: boolean;
}

@Injectable()
export class KaspaService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(KaspaService.name);
  readonly network = process.env.KASPA_NETWORK || 'testnet-10';
  readonly explorerUrl = process.env.KASPA_EXPLORER_URL || 'https://explorer-tn10.kaspa.org';
  readonly apiUrl = (process.env.KASPA_API_URL || 'https://api-tn10.kaspa.org').replace(/\/+$/, ''); // un « / » final casserait les URLs (vérification « introuvable »)
  private readonly amount = process.env.KASPA_TX_AMOUNT || '1';

  private privateKey?: kaspa.PrivateKey;
  address?: string;
  private rpc?: kaspa.RpcClient;
  private processor?: kaspa.UtxoProcessor;
  private context?: kaspa.UtxoContext;
  connected = false;
  lastError?: string;
  // Sérialise les envois : évite de dépenser deux fois le même UTXO
  private queue: Promise<unknown> = Promise.resolve();

  get simulation() {
    return !this.privateKey || !this.connected;
  }

  async onModuleInit() {
    const key = process.env.KASPA_PRIVATE_KEY?.trim();
    if (!key) {
      this.log.warn('KASPA_PRIVATE_KEY absente → mode SIMULATION (aucune transaction réelle).');
      return;
    }
    this.privateKey = new kaspa.PrivateKey(key);
    this.address = this.privateKey.toKeypair().toAddress(this.network).toString();
    this.log.log(`Wallet ${this.address} sur ${this.network}`);
    // Connexion en arrière-plan : l'API démarre même si le réseau est lent
    this.connect().catch((e) => {
      this.lastError = String(e);
      this.log.error(`Connexion Kaspa impossible, mode SIMULATION : ${e}`);
    });
  }

  private async connect() {
    const url = process.env.KASPA_RPC_URL?.trim();
    this.rpc = new kaspa.RpcClient({
      ...(url ? { url } : { resolver: new kaspa.Resolver() }),
      encoding: kaspa.Encoding.Borsh,
      networkId: this.network,
    });
    this.processor = new kaspa.UtxoProcessor({ rpc: this.rpc, networkId: this.network });
    await this.processor.start();
    this.context = new kaspa.UtxoContext({ processor: this.processor });
    await this.rpc.connect({ timeoutDuration: 15000 } as any);
    const info = await this.rpc.getServerInfo();
    if (!info.isSynced) throw new Error(`nœud ${this.rpc.url} non synchronisé`);
    await this.context.trackAddresses([this.address!]);
    this.connected = true;
    this.log.log(`Connecté à ${this.rpc.url}`);
  }

  async onModuleDestroy() {
    await this.processor?.stop().catch(() => undefined);
    await this.rpc?.disconnect().catch(() => undefined);
  }

  status() {
    return {
      mode: this.simulation ? 'SIMULATION' : 'LIVE',
      network: this.network,
      address: this.address ?? null,
      node: this.rpc?.url ?? null,
      balanceKas: this.context?.balance ? kaspa.sompiToKaspaString(this.context.balance.mature) : null,
      pendingKas: this.context?.balance ? kaspa.sompiToKaspaString(this.context.balance.pending) : null,
      lastError: this.lastError ?? null,
    };
  }

  txUrl(txHash: string) {
    return `${this.explorerUrl}/txs/${txHash}`;
  }

  /** Envoie une transaction (montant KASPA_TX_AMOUNT vers notre propre adresse) portant `payload`. */
  sendTraceTransaction(payload: Buffer): Promise<TraceTxResult> {
    if (this.simulation) {
      // Plan B : hash factice, clairement marqué comme simulé
      const fake = createHash('sha256').update(payload).update(String(Date.now())).digest('hex');
      return Promise.resolve({ txHash: fake, feesSompi: '0', simulated: true });
    }
    const run = this.queue.then(() => this.send(payload));
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Envoie la tx ; si le nœud la refuse (vue des UTXO périmée), resynchronise le wallet et réessaie une fois. */
  private async send(payload: Buffer): Promise<TraceTxResult> {
    try {
      return await this.sendOnce(payload);
    } catch (e) {
      this.log.warn(`Envoi refusé (${e instanceof Error ? e.message : e}), resynchronisation des UTXO puis nouvel essai`);
      await this.context!.clear();
      await this.context!.trackAddresses([this.address!]);
      await new Promise((r) => setTimeout(r, 1500));
      return this.sendOnce(payload);
    }
  }

  private async sendOnce(payload: Buffer): Promise<TraceTxResult> {
    const generator = new kaspa.Generator({
      entries: this.context!,
      outputs: [{ address: this.address!, amount: kaspa.kaspaToSompi(this.amount)! }],
      priorityFee: 0n,
      changeAddress: this.address!,
      payload: payload.toString('hex'),
    });
    let pending: kaspa.PendingTransaction | undefined;
    let txHash = '';
    while ((pending = await generator.next())) {
      await pending.sign([this.privateKey!]);
      txHash = await pending.submit(this.rpc!);
    }
    if (!txHash) throw new Error('Fonds insuffisants : aucune transaction générée');
    return { txHash, feesSompi: generator.summary().fees.toString(), simulated: false };
  }

  /** Lit une transaction via l'API REST publique (indépendante de KasTrace). */
  async fetchTransaction(txHash: string): Promise<{ payload: string; accepted: boolean } | null> {
    const res = await fetch(`${this.apiUrl}/transactions/${txHash}`);
    if (!res.ok) return null;
    const tx: any = await res.json();
    return { payload: tx.payload ?? '', accepted: Boolean(tx.is_accepted) };
  }
}
