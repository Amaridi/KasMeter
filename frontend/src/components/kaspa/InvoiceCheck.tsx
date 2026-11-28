import { useEffect, useState } from 'react';
import { Button } from '../ui/Button/Button';
import { api } from '@/api';
import { shortHash } from '@/utils/format';
import type { InvoiceIntegrity } from '@/types/models';
import s from './TraceActions.module.css';

/** « Vérifier la facture » : recalcule chaque ligne (reçu stocké vs Kaspa) et signale les lignes altérées. */
export function InvoiceCheck({ client, refresh, onResult }: { client: string; refresh?: number; onResult?: (r: InvoiceIntegrity | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<InvoiceIntegrity | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setResult(null); setError(null); onResult?.(null); }, [client, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  const verify = async () => {
    setBusy(true); setError(null);
    try { const r = await api.verifyInvoice(client); setResult(r); onResult?.(r); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  const altered = result?.lignes.filter((l) => !l.integre) ?? [];

  return (
    <div className={`${s.wrap} no-print`}>
      <div className={s.buttons}><Button variant="soft" disabled={busy || !client} onClick={verify}>{busy ? 'Vérification…' : 'Vérifier la facture'}</Button></div>
      {error && <p className={s.bad} role="alert">{error}</p>}
      {result && (result.integre
        ? <p className={s.ok} role="status">Facture intègre : les {result.nbLignes} ligne(s) correspondent à leurs reçus.</p>
        : <p className={s.bad} role="alert">Facture altérée : {result.nbAlterees} ligne(s) sur {result.nbLignes} ne correspondent plus à leur reçu ({altered.map((l) => shortHash(l.txHash)).join(', ')}).</p>)}
    </div>
  );
}
