import { memo } from 'react';
import { Badge } from '../ui/Badge/Badge';
import { shortHash } from '@/utils/format';
import type { TraceStatut } from '@/types/models';
import s from './TxLink.module.css';

/** Lien vers l’explorateur pour une transaction réelle, badge et identifiant en simulation. */
export const TxLink = memo(function TxLink({ txHash, explorerUrl, statut }: { txHash: string; explorerUrl: string; statut: TraceStatut }) {
  return (
    <span className={s.wrap}>
      {statut === 'SIMULE' ? (
        <>
          <span title={txHash}>{shortHash(txHash)}</span>
          <Badge tone="warn">simulé</Badge>
        </>
      ) : (
        <a href={explorerUrl} target="_blank" rel="noreferrer" className={s.link} title={txHash}>{shortHash(txHash)}</a>
      )}
    </span>
  );
});
