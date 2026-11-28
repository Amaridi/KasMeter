import { memo } from 'react';
import s from './ProgressBar.module.css';

export interface ProgressBarProps { value: number; label: string; tone?: 'blue' | 'alert' | 'onBlue'; height?: number }
export const ProgressBar = memo(function ProgressBar({ value, label, tone = 'blue', height = 8 }: ProgressBarProps) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={`${s.track} ${s[tone]}`} style={{ height }} role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className={s.fill} style={{ width: `${v}%` }} />
    </div>
  );
});
