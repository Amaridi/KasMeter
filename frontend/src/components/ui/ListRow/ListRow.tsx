import { memo, type ReactNode } from 'react';
import s from './ListRow.module.css';

export const Avatar = memo(function Avatar({ initial }: { initial: string }) {
  return <span className={s.avatar} aria-hidden="true">{initial}</span>;
});

export interface ListRowProps { initial: string; title: string; meta: string; trailing: ReactNode }
export const ListRow = memo(function ListRow({ initial, title, meta, trailing }: ListRowProps) {
  return (
    <li className={s.row}>
      <Avatar initial={initial} />
      <div className={s.text}><span className={s.title}>{title}</span><span className={s.meta}>{meta}</span></div>
      {trailing}
    </li>
  );
});
