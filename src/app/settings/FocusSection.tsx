import {
  playSound,
  RESTS,
  timerStore,
  type FocusSettings,
} from '@/features/focus-timer/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Check, Icon, Segment } from '@/shared/ui/index.ts';
import type { SectionProps } from './draft.ts';

const BREAKS = RESTS.map(
  (minutes) => [minutes, minutes === 0 ? 'None' : `${minutes} min`] as const,
);
const NAMES = ['Short', 'Middle', 'Long'];

export default function FocusSection({ draft, patch }: SectionProps) {
  const { focus } = draft;
  const started = useStoredValue(timerStore).id !== null;
  const change = (part: Partial<FocusSettings>) =>
    patch({ focus: { ...focus, ...part } });

  // The chosen length stays chosen while its number is typed.
  const setLength = (at: number, minutes: number) =>
    change({
      lengths: focus.lengths.map((old, i) => (i === at ? minutes : old)),
      length: focus.lengths[at] === focus.length ? minutes : focus.length,
    });

  return (
    <>
      <div className="focus-example" aria-hidden="true">
        <b>
          {focus.length || '–'}
          <small>minutes</small>
        </b>
        <div>
          <h4>Focus timer</h4>
          <p className="muted">
            {focus.rest
              ? 'Followed by a ' + focus.rest + ' min break'
              : 'No break after the session'}
          </p>
        </div>
      </div>
      <fieldset>
        <legend>Lengths to choose from, minutes</legend>
        <div className="form-trio">
          {focus.lengths.map((minutes, at) => (
            <input
              // The place is what tells them apart: the number is being typed.
              key={at}
              type="number"
              inputMode="numeric"
              min={1}
              max={240}
              aria-label={`${NAMES[at]} session, minutes`}
              value={minutes || ''}
              onChange={(event) => setLength(at, Number(event.target.value))}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Chosen at first</legend>
        <Segment
          options={[...new Set(focus.lengths)].map(
            (minutes) => [minutes, `${minutes} min`] as const,
          )}
          value={focus.length}
          onChange={(length) => change({ length })}
        />
      </fieldset>
      <fieldset>
        <legend>A break after a full session</legend>
        <Segment
          options={BREAKS}
          value={focus.rest}
          onChange={(rest) => change({ rest })}
        />
      </fieldset>
      <div className="settings-sound">
        <Check checked={focus.sound} onChange={(sound) => change({ sound })}>
          A sound at the end
        </Check>
        <button type="button" className="add" onClick={playSound}>
          <Icon name="play" />
          Listen
        </button>
      </div>
      <p className="muted">
        {started
          ? 'The session that has started goes on as it is. New lengths apply from the next one.'
          : 'The sound plays while the planner is open.'}
      </p>
    </>
  );
}
