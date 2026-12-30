import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import LegacyGymLink from '@/app/LegacyGymLink.tsx';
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
            {
              path: 'review',
              lazy: page(() => import('@/pages/review/index.ts')),
            },
            {
              path: 'templates',
              lazy: page(() => import('@/pages/templates/index.ts')),
            },
          ],
        },
        {
          path: 'work/:view?/:id?',
          ...inSection('planner'),
          lazy: page(() => import('@/pages/work/index.ts')),
        },
        {
          path: 'goals',
          ...inSection('goals'),
          children: [
            {
              path: ':id?',
              lazy: page(() => import('@/pages/goals/index.ts')),
            },
            {
              path: 'roadmaps',
              lazy: page(() => import('@/pages/tree/index.ts')),
            },
            {
              path: 'course/:view?',
              lazy: page(() => import('@/pages/course/index.ts')),
            },
            { path: '*', element: <Navigate to="/goals" replace /> },
          ],
        },
        {
          // Opened from the pages it reports on, so no section is highlighted.
          path: 'insights',
          lazy: page(() => import('@/pages/insights/index.ts')),
        },
        {
          path: 'gym',
          ...inSection('lifestyle'),
          children: [
            { index: true, lazy: page(() => import('@/pages/gym/index.ts')) },
            {
              path: 'exercises',
              lazy: page(() => import('@/pages/exercises/index.ts')),
            },
            {
              path: 'templates',
              lazy: page(() => import('@/pages/workout-templates/index.ts')),
            },
            { path: '*', element: <Navigate to="/gym" replace /> },
          ],
        },
        {
          path: 'reading/:id?',
          ...inSection('reading'),
          lazy: page(() => import('@/pages/reading/index.ts')),
        },
        {
          path: 'lifestyle',
          ...inSection('lifestyle'),
          children: [
            {
              path: 'habits',
              lazy: page(() => import('@/pages/habits/index.ts')),
            },
            { path: 'gym', element: <LegacyGymLink /> },
            {
              path: 'weight',
              lazy: page(() => import('@/pages/weight/index.ts')),
            },
            {
              path: 'nutrition',
              lazy: page(() => import('@/pages/nutrition/index.ts')),
            },
            { path: '*', element: <Navigate to="/lifestyle/habits" replace /> },
          ],
        },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
