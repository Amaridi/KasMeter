import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import s from './Field.module.css';

interface Base { label: string; hint?: string; hideLabel?: boolean }
type Wrap = Base & { id: string; children: ReactNode };

function Wrap({ label, hint, hideLabel, id, children }: Wrap) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : s.label}>{label}</label>
      {children}
      {hint && <span className={s.hint}>{hint}</span>}
    </div>
  );
}

export type InputProps = Base & InputHTMLAttributes<HTMLInputElement> & { pill?: boolean };
export function Input({ label, hint, hideLabel, pill, className, id, ...rest }: InputProps) {
  const auto: string = useId(); const i = id ?? auto;
  return <Wrap id={i} label={label} hint={hint} hideLabel={hideLabel}><input id={i} className={`${s.input} ${pill ? s.pill : ''} ${className ?? ''}`} {...rest} /></Wrap>;
}

export type SelectProps = Base & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly string[] };
export function Select({ label, hint, hideLabel, options, id, ...rest }: SelectProps) {
  const auto: string = useId(); const i = id ?? auto;
  return (
    <Wrap id={i} label={label} hint={hint} hideLabel={hideLabel}>
      <select id={i} className={s.input} {...rest}>{options.map((o) => <option key={o}>{o}</option>)}</select>
    </Wrap>
  );
}

export type TextareaProps = Base & TextareaHTMLAttributes<HTMLTextAreaElement>;
export function Textarea({ label, hint, hideLabel, id, className, ...rest }: TextareaProps) {
  const auto: string = useId(); const i = id ?? auto;
  return <Wrap id={i} label={label} hint={hint} hideLabel={hideLabel}><textarea id={i} className={`${s.input} ${s.area} ${className ?? ''}`} {...rest} /></Wrap>;
}

export function Checkbox({ label, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <label className={s.check}><input type="checkbox" {...rest} />{label}</label>;
}
