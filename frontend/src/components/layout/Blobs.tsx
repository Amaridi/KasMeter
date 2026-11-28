import { memo } from 'react';
import s from './Blobs.module.css';

/** Décor d'arrière-plan : blobs colorés flous qui flottent lentement. Purement décoratif. */
export const Blobs = memo(function Blobs() {
  return (
    <div className={s.blobs} aria-hidden="true">
      <span className={`${s.blob} ${s.b1}`} />
      <span className={`${s.blob} ${s.b2}`} />
      <span className={`${s.blob} ${s.b3}`} />
      <span className={`${s.blob} ${s.b4}`} />
    </div>
  );
});
