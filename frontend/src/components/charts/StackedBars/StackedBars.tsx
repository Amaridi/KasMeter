import { memo } from 'react';
import s from './StackedBars.module.css';

export interface StackedBarsProps { values: readonly number[]; colors: readonly string[]; weights: readonly number[]; label: string; height?: number }
/** Pure-CSS stacked bars: no chart lib, no canvas, near-zero memory. Each bar is split by `weights`. */
export const StackedBars = memo(function StackedBars({ values, colors, weights, label, height = 240 }: StackedBarsProps) {
  return (
    <div className={s.chart} style={{ height }} role="img" aria-label={label}>
      {values.map((v, i) => (
        <div key={i} className={s.bar} style={{ height: `${v}%` }}>
          {weights.map((w, j) => <div key={j} style={{ flex: w, background: colors[j] }} />)}
        </div>
      ))}
    </div>
  );
});
