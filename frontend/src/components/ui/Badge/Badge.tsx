import { memo, type ReactNode } from 'react';
import s from './Badge.module.css';

export type BadgeTone = 'warn' | 'mute';
export const Badge = memo(function Badge({ tone = 'warn', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`${s.badge} ${s[tone]}`}>{children}</span>;
});
