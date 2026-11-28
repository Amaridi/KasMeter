import { memo, Suspense, useEffect, useRef, type RefObject } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { PageLoader } from '../ui/Feedback/Feedback';
import { useSession } from '@/app/session';
import s from './AppLayout.module.css';

const NAV = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/api', label: 'API & prix' },
  { to: '/suivi', label: 'Suivi & factures' },
  { to: '/cles', label: 'Clés API' },
] as const;

const Sidebar = memo(function Sidebar({ onSignOut }: { onSignOut: () => void }) {
  return (
    <nav aria-label="Navigation principale" className={s.nav}>
      <span className={s.brand}>Compteur</span>
      <div className={s.links}>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={'end' in n} className={({ isActive }) => (isActive ? s.active : s.link)}>{n.label}</NavLink>
        ))}
      </div>
      <button type="button" className={s.out} onClick={onSignOut}>Se déconnecter</button>
    </nav>
  );
});

// Moves focus to <main> after each client-side navigation (not on first render),
// so keyboard and screen-reader users land on the new page content.
function useFocusMainOnRouteChange(ref: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    // preventScroll is ignored by old Safari (< 15): harmless, the page just scrolls to <main>.
    ref.current?.focus({ preventScroll: true });
  }, [pathname, ref]);
}

export function AppLayout() {
  const { signOut } = useSession();
  const mainRef = useRef<HTMLElement>(null);
  useFocusMainOnRouteChange(mainRef);
  return (
    <div className={s.shell}>
      <a href="#main" className={s.skip}>Aller au contenu</a>
      <Sidebar onSignOut={signOut} />
      <main id="main" tabIndex={-1} ref={mainRef} className={s.main}>
        <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
      </main>
    </div>
  );
}
