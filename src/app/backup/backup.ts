// The backup file: what goes into it and how it is read back. A new part of the
// data has to be added here, or named in LEFT_OUT (backup.test.ts checks it).
import { deliveredStore } from '@/app/reminders/device.ts';
import { offerStore } from '@/app/reviewOffer.ts';
import {
  draftFrom,
  readDraft,
  SETTINGS_STORES,
  writtenDraft,
  type Draft,
} from '@/app/settings/draft.ts';
import {
  currentPlanner,
  damagedPart,
  isHistory,
  PLAN_FORMAT,
  PLAN_MARKS,
  PLANNER_KEY,
  plannerError,
  planText,
  readHistory,
  readPlanner,
  runningEntry,
  saveFocus,
  stopEntry,
  writtenPlanner,
  type PlanChange,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  sessionOf,
  timerStore,
  type FocusTimer,
} from '@/features/focus-timer/index.ts';
import { readingStore, type ReadingState } from '@/entities/reading/index.ts';
import { appVersion } from '@/shared/config/index.ts';
import {
  clockOf,
  downloadFile,
  isRecord,
  readAll,
  storedValue,
  toDay,
  without,
  type Snapshot,
} from '@/shared/lib/index.ts';

const APP = 'life-os';
// Grows when an older app could no longer read the file: with the form of the plan
const FORMAT = PLAN_FORMAT;

export interface Backup {
  app: typeof APP;
  format: number;
  version: string; // of the app that made it
  created: string; // a moment, ISO 8601
  example: boolean; // made-up data
  planner: Planner;
  settings: Draft;
  reading?: ReadingState;
  timer: FocusTimer | null; // a focus session that was running or paused
  history: PlanChange[];
}

// When the download of the last backup was started
export const lastExportStore = storedValue<number | null>('lastExport', (raw) =>
  typeof raw === 'number' ? raw : null,
);

// Belongs to this browser and not to the user's data
export const LEFT_OUT = [
  ...PLAN_MARKS,
  deliveredStore.key,
  'installDismissed',
  lastExportStore.key,
  'restoring',
  offerStore.key,
  'weekFolded',
  'weekOpen',
];
// The user's own data: a sync will bring it to every device
const { theme, accent, look, ...ofUser } = SETTINGS_STORES;
export const FOR_ALL_DEVICES = [
  PLANNER_KEY,
  readingStore.key,
  ...Object.values(ofUser).map(({ key }) => key),
];
// Goes into a backup, but every device keeps its own: a screen is dark or light, and
// a focus session runs, where the user sits
export const FOR_THIS_DEVICE = [timerStore, theme, accent, look].map(
  ({ key }) => key,
);
export const BACKED_UP = [...FOR_ALL_DEVICES, ...FOR_THIS_DEVICE];

// Which version goes into a copy: that of this tab or, while there are two, the
// one that another tab has stored (conflictStore)
export type Version = 'this' | 'other';

export function makeBackup(
  history: PlanChange[],
  version: Version = 'this',
): Backup {
  const mine = version === 'this';
  const planner = mine ? currentPlanner() : writtenPlanner();
  const timer = mine ? timerStore.get() : timerStore.written();
  return {
    app: APP,
    format: FORMAT,
    version: appVersion,
    created: new Date().toISOString(),
    example: planner.example,
    planner,
    settings: mine ? readDraft() : writtenDraft(),
    reading: mine ? readingStore.get() : readingStore.written(),
    timer: timer.id ? timer : null,
    history,
  };
}

/* Reading */

// What the first copies could not have yet
const ADDED_LATER = ['countdowns', 'priorities', 'notes'];
// Added without a new format, so any file may lack it
const OPTIONAL = [
  'reviews',
  'events',
  'templates',
  'workoutTemplates',
  'dayStarts',
  'imports',
  'ingredients',
  'foodLogs',
];
// What the format before it did not have
const ADDED_IN_4 = ['exercises'];
const ADDED_IN_5 = ['meals', 'foodTargets'];
const ADDED_IN_6 = ['habitDays'];
const ADDED_IN_7 = ['lessons', 'interviews'];

function plannerFrom(raw: unknown, format: number): Planner {
  // Before the conversion: it puts empty lists in place of what is not there.
  const part = damagedPart(raw, [
    ...OPTIONAL,
    ...(format < 2 ? ADDED_LATER : []),
    ...(format < 4 ? ADDED_IN_4 : []),
    ...(format < 5 ? ADDED_IN_5 : []),
    ...(format < 6 ? ADDED_IN_6 : []),
    ...(format < 7 ? ADDED_IN_7 : []),
  ]);
  if (part)
    throw new Error(`The file is damaged. “${part}” is missing or damaged.`);
  let planner: Planner | null = null;
  try {
    // Without a format it is an older plan, whose sets are converted.
    planner = readPlanner(format < 3 ? raw : { format, plan: raw });
  } catch {
    // Not even close to a planner: the same answer as below
  }
  if (!planner) throw new Error('The plan in this file cannot be read.');
  const error = plannerError(planner);
  if (error) throw new Error(`The file is damaged. ${error}.`);
  return planner;
}

const isFormat = (raw: unknown): raw is number =>
  Number.isInteger(raw) && Number(raw) >= 1;

// Checks everything before anything is replaced. The message of the error is for
// the user.
export function readBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('This is not a backup, or the file is cut short.');
  }
  if (!isRecord(raw) || raw.app !== APP || !isFormat(raw.format))
    throw new Error('This is not a backup of Life OS.');
  const version = typeof raw.version === 'string' ? raw.version : '?';
  if (raw.format > FORMAT)
    throw new Error(
      `This backup was made by a newer version (${version}). Update the app first: Settings, About Life OS.`,
    );
  const { created, settings, history } = raw;
  if (typeof created !== 'string' || Number.isNaN(Date.parse(created)))
    throw new Error('The file is damaged. It does not say when it was made.');
  if (!isRecord(settings))
    throw new Error('The file is damaged. It has no settings.');
  if (!isHistory(history))
    throw new Error('The file is damaged. The history cannot be read.');
  const planner = plannerFrom(raw.planner, raw.format);
  const timer = timerStore.parse(raw.timer);
  if (raw.timer && !timer.id)
    throw new Error('The file is damaged. The focus timer cannot be read.');
  return {
    app: APP,
    format: FORMAT,
    version,
    created,
    example: planner.example,
    planner,
    // A copy without Today was made before the compact look, so it is not a new user's.
    settings: draftFrom(({ parse }, key) =>
      parse(settings[key] ?? (key === 'today' ? {} : undefined)),
    ),
    reading:
      raw.reading === undefined ? undefined : readingStore.parse(raw.reading),
    timer: timer.id ? timer : null,
    history,
  };
}

/* Timers of a backup */

export const isRunning = ({
  planner,
  timer,
}: Pick<Backup, 'planner' | 'timer'>) =>
  timer !== null || runningEntry(planner) !== undefined;

// Stops them at the moment of the backup. The focus session is recorded under its
// own id, so it is never counted twice.
export function withTimersStopped(backup: Backup): Backup {
  const at = Date.parse(backup.created);
  const session = backup.timer && sessionOf(backup.timer, at);
  const planner = stopEntry(backup.planner, at);
  return {
    ...backup,
    planner: session ? saveFocus(planner, session) : planner,
    timer: null,
  };
}

// What the device will hold with this backup in place
export function valuesOf(backup: Backup): Snapshot {
  return {
    ...without(readAll(), timerStore.key),
    ...Object.fromEntries(
      Object.entries(SETTINGS_STORES).map(([part, { key }]) => [
        key,
        JSON.stringify(backup.settings[part as keyof Draft]),
      ]),
    ),
    [PLANNER_KEY]: planText(backup.planner),
    ...(backup.reading && {
      [readingStore.key]: JSON.stringify(backup.reading),
    }),
    ...(backup.timer && { [timerStore.key]: JSON.stringify(backup.timer) }),
  };
}

/* Files */

// life-os-2026-12-25-1305.json
export function fileName(name: string, extension: string): string {
  const now = Date.now();
  return `${name}-${toDay(now)}-${clockOf(now).replace(':', '')}.${extension}`;
}

export interface Exported {
  file: string;
  warning: string | null;
}

// Starts the download and reads the copy back, as a restore would do.
export async function exportBackup(version?: Version): Promise<Exported> {
  let warning: string | null = null;
  const history = await readHistory().catch((): PlanChange[] => {
    warning =
      'The history of changes could not be read and is not in the file.';
    return [];
  });
  const text = JSON.stringify(makeBackup(history, version));
  const file = fileName(version === 'other' ? `${APP}-other-tab` : APP, 'json');
  downloadFile(file, text, 'application/json');
  try {
    readBackup(text);
    lastExportStore.set(Date.now());
  } catch (error) {
    warning = `This copy would not restore. ${error instanceof Error ? error.message : ''}`;
  }
  return { file, warning };
}

// The stored text as it is, for data that cannot be read
export function exportRaw(): string {
  const file = fileName(`${APP}-unread`, 'json');
  downloadFile(file, JSON.stringify(readAll(), null, 2), 'application/json');
  return file;
}
