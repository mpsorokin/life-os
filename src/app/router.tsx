import type { ComponentType } from 'react';
import { Navigate, createBrowserRouter } from 'react-router';
import RootLayout from '@/app/RootLayout.tsx';
import RouteError from '@/app/RouteError.tsx';

// Каждая страница в своём файле: первый заход грузит только нужную.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

// basename: на GitHub Pages сайт лежит в подпапке /life-os/.
export const router = createBrowserRouter(
  [
    {
      element: <RootLayout />,
      errorElement: <RouteError />,
      hydrateFallbackElement: <></>,
      children: [
        { index: true, lazy: page(() => import('@/pages/today/index.ts')) },
        { path: 'week', lazy: page(() => import('@/pages/week/index.ts')) },
        { path: 'habits', lazy: page(() => import('@/pages/habits/index.ts')) },
        { path: 'gym', lazy: page(() => import('@/pages/gym/index.ts')) },
        { path: 'tree', lazy: page(() => import('@/pages/tree/index.ts')) },
        { path: 'year', lazy: page(() => import('@/pages/year/index.ts')) },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
