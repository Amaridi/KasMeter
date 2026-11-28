import { memo, Suspense, useEffect, useRef, type RefObject } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { PageLoader } from '../ui/Feedback/Feedback';
import { useSession } from '@/app/session';
import { NetworkBadge } from '../kaspa/NetworkBadge';
import { Blobs } from './Blobs';
import s from './AppLayout.module.css';

const NAV = [
  { to: '/', label: 'Accueil', icon: '◈', key: '1', end: true },
  { to: '/modeles', label: 'Modèles & prix', icon: '◇', key: '2' },
  { to: '/suivi', label: 'Suivi & factures', icon: '▣', key: '3' },
] as const;

const SHORTCUTS = [
  { href: 'http://localhost:3000/api', label: 'API · Swagger' },
  { href: 'https://explorer-tn10.kaspa.org', label: 'Explorateur Kaspa' },
  { href: 'https://github.com/Amaridi/KasMeter', label: 'Code source' },
] as const;

/** Raccourcis clavier : Alt+1, Alt+2, Alt+3 pour changer de page. */
function useNavShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const item = NAV.find((n) => n.key === e.key);
      if (item) { e.preventDefault(); navigate(item.to); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}

const Sidebar = memo(function Sidebar({ onSignOut }: { onSignOut: () => void }) {
  return (
    <nav aria-label="Navigation principale" className={s.nav}>
      <span className={s.brand}><i className={s.logo} aria-hidden="true" />KasTrace</span>
      <div className={s.links}>
        <span className={s.section}>Navigation</span>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={'end' in n} className={({ isActive }) => (isActive ? s.active : s.link)}>
            <span className={s.icon} aria-hidden="true">{n.icon}</span>
            <span className={s.label}>{n.label}</span>
            <kbd className={s.kbd} aria-label={`Raccourci Alt ${n.key}`}>⌥{n.key}</kbd>
          </NavLink>
        ))}
        <span className={s.section}>Raccourcis</span>
        {SHORTCUTS.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={s.ext}>{l.label}<span aria-hidden="true">↗</span></a>
        ))}
      </div>
      <NetworkBadge />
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
  useNavShortcuts();
  const mainRef = useRef<HTMLElement>(null);
  useFocusMainOnRouteChange(mainRef);
  return (
    <div className={s.shell}>
      <Blobs />
      <a href="#main" className={s.skip}>Aller au contenu</a>
      <Sidebar onSignOut={signOut} />
      <main id="main" tabIndex={-1} ref={mainRef} className={s.main}>
        <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
      </main>
    </div>
  );
}
