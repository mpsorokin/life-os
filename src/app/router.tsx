import type { ComponentType } from 'react';
import { Navigate, createBrowserRouter } from 'react-router';
import Moved from '@/app/Moved.tsx';
import RootLayout from '@/app/RootLayout.tsx';
import RouteError from '@/app/RouteError.tsx';
import { inSection } from '@/app/sections.ts';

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
        {
          index: true,
          ...inSection('today'),
          lazy: page(() => import('@/pages/today/index.ts')),
        },
        {
          path: 'planner',
          ...inSection('planner'),
          children: [
            {
              path: ':view?',
              lazy: page(() => import('@/pages/week/index.ts')),
            },
            { path: 'year', lazy: page(() => import('@/pages/year/index.ts')) },
            {
              path: 'inbox',
              lazy: page(() => import('@/pages/inbox/index.ts')),
            },
          ],
        },
        {
          path: 'work/:view?/:id?',
          ...inSection('work'),
          lazy: page(() => import('@/pages/work/index.ts')),
        },
        {
          path: 'goals',
          ...inSection('goals'),
          children: [
            { index: true, lazy: page(() => import('@/pages/goals/index.ts')) },
            {
              path: 'roadmaps',
              lazy: page(() => import('@/pages/tree/index.ts')),
            },
            { path: '*', element: <Navigate to="/goals" replace /> },
          ],
        },
        {
          path: 'lifestyle',
          ...inSection('lifestyle'),
          children: [
            {
              path: 'habits',
              lazy: page(() => import('@/pages/habits/index.ts')),
            },
            { path: 'gym', lazy: page(() => import('@/pages/gym/index.ts')) },
            {
              path: 'weight',
              lazy: page(() => import('@/pages/weight/index.ts')),
            },
            { path: '*', element: <Navigate to="/lifestyle/habits" replace /> },
          ],
        },

        // Addresses from before the five sections: bookmarks, shortcuts of the
        // installed app.
        { path: 'week/:view?', element: <Moved to="/planner/:view" /> },
        { path: 'year', element: <Moved to="/planner/year" /> },
        { path: 'year/goals', element: <Moved to="/goals" /> },
        { path: 'tree', element: <Moved to="/goals/roadmaps" /> },
        { path: 'habits', element: <Moved to="/lifestyle/habits" /> },
        { path: 'gym', element: <Moved to="/lifestyle/gym" /> },

        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
