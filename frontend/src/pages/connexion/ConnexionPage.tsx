import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button/Button';
import { ErrorNotice } from '@/components/ui/Feedback/Feedback';
import { Input } from '@/components/ui/Field/Field';
import { useSession } from '@/app/session';
import s from './ConnexionPage.module.css';

export default function ConnexionPage() {
  const { session, signIn } = useSession();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (session) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    // On success the session flips and <Navigate> above redirects.
    try { await signIn(email); } catch { setFailed(true); setBusy(false); }
  };

  return (
    <div className={s.page}>
      <div className={s.top}><span className={s.brand}>Compteur</span><a href="#aide">Besoin d'aide ?</a></div>
      <div className={s.center}>
        <form className={s.card} onSubmit={submit}>
          <div className={s.intro}>
            <h1>Bon retour</h1>
            <p>Connectez-vous pour suivre les comptes IA de votre entreprise.</p>
          </div>
          <Input label="E-mail professionnel" type="email" required placeholder="prenom.nom@entreprise.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          {failed && <ErrorNotice message="Connexion impossible. Réessayez." />}
          <Button type="submit" size="lg" disabled={busy}>Continuer</Button>
          <Button variant="soft" size="lg">Se connecter avec le SSO</Button>
          <p className={s.note}>Accès réservé à [NOM DE L'ENTREPRISE]</p>
        </form>
      </div>
    </div>
  );
}
