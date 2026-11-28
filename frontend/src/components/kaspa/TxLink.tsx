import { memo } from 'react';
import { Badge } from '../ui/Badge/Badge';
import { shortHash } from '@/utils/format';
import type { TraceStatut } from '@/types/models';
import s from './TxLink.module.css';

/** Lien vers la transaction sur l'explorateur Kaspa ; badge « simulé » si aucun envoi réel. */
export const TxLink = memo(function TxLink({ txHash, explorerUrl, statut }: { txHash: string; explorerUrl: string; statut: TraceStatut }) {
  return (
    <span className={s.wrap}>
      <a href={explorerUrl} target="_blank" rel="noreferrer" className={s.link} title={txHash}>{shortHash(txHash)}</a>
      {statut === 'SIMULE' && <Badge tone="warn">simulé</Badge>}
    </span>
  );
});
