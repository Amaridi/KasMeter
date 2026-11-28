import { memo, type ReactNode } from 'react';
import s from './PageHeader.module.css';

export const PageHeader = memo(function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className={s.head}>
      <div className={s.text}><h1>{title}</h1>{subtitle && <span>{subtitle}</span>}</div>
      {actions && <div className={s.actions}>{actions}</div>}
    </header>
  );
});
