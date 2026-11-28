import { type ButtonHTMLAttributes } from 'react';
import s from './Button.module.css';

export type ButtonVariant = 'primary' | 'soft' | 'outline' | 'dark';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: ButtonVariant; size?: 'md' | 'lg' }

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={[s.btn, s[variant], s[size], className].filter(Boolean).join(' ')} {...rest} />;
}
