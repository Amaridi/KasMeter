import { memo } from 'react';
import s from './SegmentedControl.module.css';

export interface SegmentedControlProps<T extends string> { label: string; tabs: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void }
function SegmentedControlInner<T extends string>({ label, tabs, value, onChange }: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} className={s.list}>
      {tabs.map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === value} className={t.id === value ? s.on : s.tab} onClick={() => onChange(t.id)}>{t.label}</button>
      ))}
    </div>
  );
}
export const SegmentedControl = memo(SegmentedControlInner) as typeof SegmentedControlInner;
