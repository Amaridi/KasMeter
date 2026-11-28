import { memo, type HTMLAttributes } from 'react';
import s from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> { as?: 'div' | 'section' | 'form'; flush?: boolean }
export const Card = memo(function Card({ as: Tag = 'section', flush, className, ...rest }: CardProps) {
  return <Tag className={[s.card, flush ? s.flush : '', className].filter(Boolean).join(' ')} {...(rest as object)} />;
});
