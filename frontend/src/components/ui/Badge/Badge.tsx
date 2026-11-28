import { memo, type ReactNode } from 'react';
import s from './Badge.module.css';

export type BadgeTone = 'info' | 'warn' | 'neutral' | 'mute';
export const Badge = memo(function Badge({ tone = 'info', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`${s.badge} ${s[tone]}`}>{children}</span>;
});
