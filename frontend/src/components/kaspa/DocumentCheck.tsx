import { useRef, useState, type ChangeEvent } from 'react';
import { Card } from '../ui/Card/Card';
import { ErrorNotice } from '../ui/Feedback/Feedback';
import { TxLink } from './TxLink';
import { api, ApiError } from '@/api';
import { hashFile } from '@/utils/hashFile';
import { formatDate, shortHash } from '@/utils/format';
import type { DocumentLookup } from '@/types/models';
import s from './DocumentCheck.module.css';

/** « Ce document a-t-il été envoyé à une IA ? » : l'empreinte est calculée ici, le fichier ne quitte pas le poste. */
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
      setError(err instanceof ApiError && err.status === 404 ? 'Recherche de document indisponible (404).' : err instanceof Error ? err.message : String(err));
    } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const traces = (result?.traces ?? []).filter((t) => !client || t.client === client);

  return (
    <Card className={s.card}>
      <h2>Ce document a-t-il été envoyé à une IA ?</h2>
      <p className={s.muted}>Choisissez un fichier : son empreinte SHA-256 est calculée dans votre navigateur (le fichier n'est pas envoyé) puis comparée aux reçus enregistrés (en mode LIVE, elle figure aussi dans le reçu on-chain).</p>
      <label className={s.pick}>
        <span className="sr-only">Fichier à vérifier</span>
        <input ref={input} type="file" onChange={onFile} disabled={busy} />
      </label>
      {busy && <p role="status" className={s.muted}>Calcul de l'empreinte et recherche…</p>}
      {error && <ErrorNotice message={error} />}
      {result && !busy && (traces.length === 0
        ? <p className={s.no} role="status">Aucun reçu ne contient l'empreinte de « {name} » ({shortHash(result.sha256)}) : ce document n'a pas été envoyé à une IA via KasTrace.</p>
        : <div role="status">
            <p className={s.yes}>« {name} » a été envoyé à une IA {traces.length} fois (empreinte {shortHash(result.sha256)}) :</p>
            <ul className={s.list}>{traces.map((t) => (
              <li key={t.txHash}>{formatDate(t.timestamp)} · {t.collaborateur} · {t.dossier} · {t.modele} · <TxLink txHash={t.txHash} explorerUrl={t.explorerUrl} statut={t.statut} /></li>
            ))}</ul>
          </div>)}
    </Card>
  );
}
