import { memo, type HTMLAttributes } from 'react';
import s from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> { as?: 'div' | 'section' | 'form'; radius?: 'md' | 'lg'; flush?: boolean }
export const Card = memo(function Card({ as: Tag = 'section', radius = 'md', flush, className, ...rest }: CardProps) {
  return <Tag className={[s.card, radius === 'lg' ? s.lg : '', flush ? s.flush : '', className].filter(Boolean).join(' ')} {...(rest as object)} />;
});
