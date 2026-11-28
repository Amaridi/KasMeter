import { memo } from 'react';
import { Card } from '../Card/Card';
import s from './StatCard.module.css';

export interface StatCardProps { label: string; value: string; note?: string; accent?: boolean }
export const StatCard = memo(function StatCard({ label, value, note, accent }: StatCardProps) {
  return (
    <Card as="div" className={s.card}>
      <span className={s.label}>{label}</span>
      <span className={accent ? s.valueAccent : s.value}>{value}</span>
      {note && <span className={s.label}>{note}</span>}
    </Card>
  );
});
