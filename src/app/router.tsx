import type { ComponentType } from 'react';
import { Navigate, createBrowserRouter } from 'react-router';
import RootLayout from '@/app/RootLayout.tsx';
import RouteError from '@/app/RouteError.tsx';

// Each page is its own chunk: the first visit loads only the one needed.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

// basename: on GitHub Pages the site lives under /life-os/.
export const router = createBrowserRouter(
  [
    {
      element: <RootLayout />,
      errorElement: <RouteError />,
      hydrateFallbackElement: <></>,
      children: [
        { index: true, lazy: page(() => import('@/pages/today/index.ts')) },
        {
          path: 'week/:view?',
          lazy: page(() => import('@/pages/week/index.ts')),
        },
        {
          path: 'work/:view?/:id?',
          lazy: page(() => import('@/pages/work/index.ts')),
        },
        { path: 'habits', lazy: page(() => import('@/pages/habits/index.ts')) },
        { path: 'gym', lazy: page(() => import('@/pages/gym/index.ts')) },
        { path: 'tree', lazy: page(() => import('@/pages/tree/index.ts')) },
        {
          path: 'year/:view?',
          lazy: page(() => import('@/pages/year/index.ts')),
        },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
