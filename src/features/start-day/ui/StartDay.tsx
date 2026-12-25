import { lazyDialog } from '@/shared/ui/index.ts';

export const StartDay = lazyDialog(() => import('./StartDayDialog.tsx'));
