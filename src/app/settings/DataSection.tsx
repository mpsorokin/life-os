import { useEffect, useState } from 'react';
import { usePlanner } from '@/entities/planner/index.ts';
import { counted, storedBytes, toDay, useNow } from '@/shared/lib/index.ts';

const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function DataSection() {
  const planner = usePlanner(toDay(useNow()));
  // null: the browser does not say
  const [kept, setKept] = useState<boolean | null>(null);
  useEffect(() => {
    // Not there over plain http, although the types say it always is.
    const storage = navigator.storage as StorageManager | undefined;
    storage?.persisted?.().then(setKept, () => {});
  }, []);
  return (
    <>
      <p>
        Everything is stored in this browser, on this device. There is no copy
        anywhere else: clearing the data of the browser deletes the planner.
      </p>
      <dl className="settings-facts">
        <dt>In the planner</dt>
        <dd>
          {[
            counted(planner.tasks.length, 'task'),
            counted(planner.goals.length, 'goal'),
            counted(planner.workouts.length, 'workout'),
          ].join(', ')}
          {planner.example && ', all of it made up'}
        </dd>
        <dt>Takes</dt>
        <dd>{sizeLabel(storedBytes())}</dd>
        {kept !== null && (
          <>
            <dt>If the device runs out of space</dt>
            <dd>
              {kept
                ? 'the browser keeps the planner'
                : 'the browser may delete the planner. An installed app is safer'}
            </dd>
          </>
        )}
      </dl>
    </>
  );
}
