import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

// One chunk per page: only the visited screen is downloaded and kept in memory.
const Connexion = lazy(() => import('@/pages/connexion/ConnexionPage'));
const Accueil = lazy(() => import('@/pages/accueil/AccueilPage'));
const Api = lazy(() => import('@/pages/api/ApiPage'));
const Suivi = lazy(() => import('@/pages/suivi/SuiviPage'));
const Client = lazy(() => import('@/pages/client/ClientPage'));

export const router = createBrowserRouter([
  { path: '/connexion', element: <Connexion /> },
  {
    element: <ProtectedRoute />,
    children: [{
      element: <AppLayout />,
      children: [
        { index: true, element: <Accueil /> },
        { path: 'modeles', element: <Api /> },
        { path: 'suivi', element: <Suivi /> },
        { path: 'client/:nom', element: <Client /> },
      ],
    }],
  },
]);
