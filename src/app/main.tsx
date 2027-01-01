import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/onest/index.css';
import '@fontsource/caveat/600.css';
import '@/app/styles/base.css';
import '@/app/styles/palettes.css';
import '@/app/styles/layout.css';
import '@/app/styles/controls.css';
import '@/app/styles/dialog.css';
import '@/app/styles/patterns.css';
import '@/app/styles/night.css';
import '@/app/styles/print.css';
import {
  checkForUpdates,
  loadNextPageInFull,
  updateStore,
} from '@/app/appUpdates.ts';
import { finishRestore } from '@/app/backup/restore.ts';
import { watchKeyboard } from '@/app/keyboard.ts';
import { router } from '@/app/router.tsx';
import { startTheme } from '@/app/theme.ts';
import { settleToday } from '@/entities/account/index.ts';
import { openPlan } from '@/entities/planner/index.ts';
import {
  keepDataWhenInstalled,
  listenForInstallOffer,
} from '@/features/install-app/index.ts';
import {
  isLoadingAhead,
  reloadOnce,
  startLoadingAhead,
} from '@/shared/lib/index.ts';

// The old version's file is gone: reopen the requested page in the new version.
window.addEventListener('vite:preloadError', (event) => {
  if (isLoadingAhead()) return;
  const next = router.state.navigation.location;
  if (reloadOnce(next && router.createHref(next))) event.preventDefault();
});

settleToday(); // first: it asks whether anything is stored yet
startTheme();
watchKeyboard();
listenForInstallOffer();
keepDataWhenInstalled();

let updated = false;
registerSW({
  onRegisteredSW: (_url, registration) => {
    if (!registration) return;
    updateStore.set({ ...updateStore.get(), registration });
    checkForUpdates(registration);
  },
  onNeedReload: () => {
    if (updated) return;
    updated = true;
    updateStore.set({ ...updateStore.get(), ready: true });
    loadNextPageInFull(router);
  },
});

const root = document.getElementById('root');
if (!root) throw new Error('No #root element');

// The page of the address is loaded, so the rest does not get in its way.
const stopWaiting = router.subscribe(({ initialized }) => {
  if (!initialized) return;
  stopWaiting();
  startLoadingAhead();
});

void openPlan()
  .then(finishRestore)
  .then(() =>
    createRoot(root).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
