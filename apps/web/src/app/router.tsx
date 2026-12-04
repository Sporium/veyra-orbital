import { createBrowserRouter } from 'react-router';
import type { RouteObject } from 'react-router';
import { lazyWithRetry } from '../lib/lazy-with-retry';
import { ROUTES } from '../content/site';
import Landing from '../pages/Landing';
import { Shell } from './Shell';
import { withRouteTransition } from './route-transition';

// The reserve flow is its own chunk (Motion, RHF, TanStack Query, zod live behind it).
const ReservePage = lazyWithRetry(() => import('../features/reserve/ReservePage'));

const Kit = lazyWithRetry(() => import('../pages/Kit'));

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { path: ROUTES.landing, element: <Landing /> },
      { path: ROUTES.reserve, element: <ReservePage /> },
      // Living style guide: not linked from anywhere, noindex.
      { path: '/_kit', element: <Kit /> },
      { path: '*', lazy: async () => ({ Component: (await import('../pages/NotFound')).default }) },
    ],
  },
];

export const createRouter = () => withRouteTransition(createBrowserRouter(routes));
