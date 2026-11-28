import { Injectable } from '@nestjs/common';
import { MOCK_STATUS, MOCK_TRACE } from '../common/mocks';

export interface TraceTxResult {
  txHash: string;
  feesSompi: string;
  simulated: boolean;
}

/**
 * Accès au réseau Kaspa (SDK WASM rusty-kaspa 2.1.0, package `kaspa-wasm`).
 * TODO B2 : connexion RPC (Resolver ou KASPA_RPC_URL), UtxoProcessor/UtxoContext,
 * envoi sérialisé d'une tx de KASPA_TX_AMOUNT KAS vers soi-même avec payload,
 * mode SIMULATION sans clé.
 */
@Injectable()
export class KaspaService {
  status() {
    return MOCK_STATUS;
  }

  async sendTraceTransaction(_payload: Buffer): Promise<TraceTxResult> {
    return { txHash: MOCK_TRACE.txHash, feesSompi: '20000', simulated: true };
  }

  /** Lecture via l'API REST publique (KASPA_API_URL). */
  async fetchTransaction(_txHash: string): Promise<{ payload: string; accepted: boolean } | null> {
    return null;
  }
}
