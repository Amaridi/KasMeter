import { memo, useState } from 'react';
import { Button } from '../ui/Button/Button';
import { api } from '@/api';
import type { TraceIntegrity } from '@/types/models';
import s from './TraceActions.module.css';

const TAMPER_COST = 99;

/** Résultat d'intégrité d'un reçu : recalcul des métadonnées stockées vs payload Kaspa. */
export function IntegrityNotice({ r }: { r: TraceIntegrity }) {
  return r.integre
    ? <p className={s.ok} role="status">Intègre : les métadonnées correspondent au reçu {r.source === 'chain' ? 'écrit sur Kaspa' : 'enregistré à sa création (mode simulé, pas de lecture on-chain)'}.</p>
    : <p className={s.bad} role="alert">Altéré : {r.raison ?? 'empreinte différente'}.</p>;
}

/** « Vérifier » (intégrité) pour un reçu ; « Modifier le log (démo) » uniquement si `onTampered` est fourni (écran entreprise). */
export const TraceActions = memo(function TraceActions({ txHash, onTampered }: { txHash: string; onTampered?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TraceIntegrity | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (job: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await job(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const verify = () => run(async () => setResult(await api.verifyTrace(txHash)));
  const tamper = () => run(async () => { await api.tamper(txHash, TAMPER_COST); setResult(null); onTampered?.(); });

  return (
    <div className={s.wrap}>
      <div className={s.buttons}>
        <Button variant="soft" disabled={busy} onClick={verify}>{busy ? '…' : 'Vérifier'}</Button>
        {onTampered && <Button variant="outline" disabled={busy} onClick={tamper} title={`Démo : passe le coût stocké à ${TAMPER_COST} € sans toucher à la blockchain`}>Modifier le log (démo)</Button>}
      </div>
      {result && <IntegrityNotice r={result} />}
      {error && <p className={s.bad} role="alert">{error}</p>}
    </div>
  );
});
