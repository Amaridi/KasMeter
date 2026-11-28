import { memo } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/api';
import { formatKas } from '@/utils/format';
import s from './NetworkBadge.module.css';

/** État de la connexion Kaspa : LIVE (vraies transactions) ou SIMULATION. */
export const NetworkBadge = memo(function NetworkBadge() {
  const { data, error } = useAsync((signal) => api.getStatus(signal));
  if (error) return <span className={`${s.badge} ${s.off}`}>Back injoignable</span>;
  if (!data) return null;
  const live = data.mode === 'LIVE';
  return (
    <span className={`${s.badge} ${live ? s.live : s.sim}`} title={data.address ?? undefined}>
      <strong>{data.mode}</strong>
      <span>{data.network}{data.balanceKas !== null ? ` · ${formatKas(data.balanceKas)}` : ''}</span>
    </span>
  );
});
