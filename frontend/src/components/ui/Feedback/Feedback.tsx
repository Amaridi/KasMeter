import { memo } from 'react';
import s from './Feedback.module.css';

export const PageLoader = memo(function PageLoader() { return <div className={s.loader} role="status" aria-live="polite">Chargement…</div>; });
export const ErrorNotice = memo(function ErrorNotice({ message }: { message: string }) { return <div className={s.error} role="alert">{message}</div>; });
