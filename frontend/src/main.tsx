import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from '@/app/router';
import { SessionProvider } from '@/app/session';
import { PageLoader } from '@/components/ui/Feedback/Feedback';
import '@/styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <Suspense fallback={<PageLoader />}><RouterProvider router={router} /></Suspense>
    </SessionProvider>
  </StrictMode>,
);
