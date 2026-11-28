import { useRef, useState, type ChangeEvent } from 'react';
import { Card } from '../ui/Card/Card';
import { ErrorNotice } from '../ui/Feedback/Feedback';
import { TxLink } from './TxLink';
import { api, ApiError } from '@/api';
import { hashFile } from '@/utils/hashFile';
import { formatDate, shortHash } from '@/utils/format';
import type { DocumentLookup } from '@/types/models';
import s from './DocumentCheck.module.css';

/** « Retrouver les reçus associés à un document » : l'empreinte est calculée ici, le fichier ne quitte pas le poste. */
export function DocumentCheck({ client }: { client?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [result, setResult] = useState<DocumentLookup | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError(null); setResult(null); setName(file.name);
    try {
      const doc = await hashFile(file);
      setResult(await api.getDocument(doc.sha256));
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? 'Registre de documents indisponible (404) : le back ne propose pas encore cette recherche.' : err instanceof Error ? err.message : String(err));
    } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const traces = (result?.traces ?? []).filter((t) => !client || t.client === client);

  return (
    <Card className={s.card}>
      <h2>Retrouver les reçus associés à un document</h2>
      <p className={s.muted}>Choisissez un fichier : son empreinte SHA-256 est calculée dans votre navigateur (le fichier n'est pas envoyé) puis recherchée dans les reçus enregistrés par KasTrace.</p>
      <label className={s.pick}>
        <span className="sr-only">Fichier à vérifier</span>
        <input ref={input} type="file" onChange={onFile} disabled={busy} />
      </label>
      {busy && <p role="status" className={s.muted}>Calcul de l'empreinte et recherche…</p>}
      {error && <ErrorNotice message={error} />}
      {result && !busy && (traces.length === 0
        ? <p className={s.no} role="status">Aucun reçu ne contient l'empreinte de « {name} » ({shortHash(result.sha256)}).</p>
        : <div role="status">
            <p className={s.yes}>L’empreinte de « {name} » ({shortHash(result.sha256)}) figure dans {traces.length} reçu(x).</p>
            <ul className={s.list}>{traces.map((t) => (
              <li key={t.txHash}>{formatDate(t.timestamp)} · {t.collaborateur} · {t.dossier} · {t.modele} · <TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /></li>
            ))}</ul>
          </div>)}
    </Card>
  );
}
