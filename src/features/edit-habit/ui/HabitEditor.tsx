import { useStoredValue } from '@/shared/lib/index.ts';
import { lazyDialog } from '@/shared/ui/index.ts';
import { openedDialog } from '../model/dialogs.ts';

const HabitDialog = lazyDialog(() => import('./HabitDialog.tsx'));
const HabitDay = lazyDialog(() => import('./HabitDay.tsx'));
const BreakDialog = lazyDialog(() => import('./BreakDialog.tsx'));
const LinkDialog = lazyDialog(() => import('./LinkDialog.tsx'));

// The dialogs about habits, one for the whole app: see model/dialogs.ts
export function HabitEditor({ dark = false }: { dark?: boolean }) {
  const opened = useStoredValue(openedDialog);
  if (!opened) return null;
  switch (opened.kind) {
    case 'edit':
      return <HabitDialog draft={opened.draft} dark={dark} />;
    case 'day':
      return <HabitDay id={opened.id} day={opened.day} />;
    case 'link':
      return <LinkDialog id={opened.id} />;
    default:
      return <BreakDialog id={opened.id} kind={opened.kind} />;
  }
}
