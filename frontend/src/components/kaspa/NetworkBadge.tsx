import { memo } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { useTick } from '@/hooks/useTick';
import { api } from '@/api';
import { formatKas } from '@/utils/format';
import s from './NetworkBadge.module.css';

const short = (a: string) => `${a.slice(0, 14)}…${a.slice(-6)}`;

/** État de la connexion Kaspa : LIVE (vraies transactions) ou SIMULATION. Rafraîchi toutes les 5 s. */
export const NetworkBadge = memo(function NetworkBadge() {
  const [tick] = useTick();
  const { data, error } = useAsync((signal) => api.getStatus(signal), [tick]);
  if (error && !data) return <div className={`${s.card} ${s.off}`}><span className={s.mode}><i className={s.dot} />Back injoignable</span></div>;
  if (!data) return null;
  const live = data.mode === 'LIVE';
  return (
    <div className={`${s.card} ${live ? s.live : s.sim}`}>
      <div className={s.top}>
        <span className={s.mode}><i className={s.dot} />{data.mode}</span>
        <span className={s.net}>{data.network}</span>
      </div>
      {data.balanceKas !== null && (
        <div className={s.balance}>
          <span className={s.label}>Solde du wallet</span>
          <strong>{formatKas(data.balanceKas)}</strong>
        </div>
      )}
      {data.address && (
        <a className={s.addr} href={`https://explorer-tn10.kaspa.org/addresses/${data.address}`} target="_blank" rel="noreferrer" title={data.address}>
          {short(data.address)} ↗
        </a>
      )}
      {!live && <span className={s.hint}>Aucune transaction réelle : wallet absent ou réseau en cours de connexion</span>}
    </div>
  );
});
