import {
  initialPreferences,
  setPreferences,
  type Preferences,
} from '@/entities/reading/index.ts';
import { Dialog, Segment } from '@/shared/ui/index.ts';

export default function ReaderSettings({
  prefs,
  close,
}: {
  prefs: Preferences;
  close: () => void;
}) {
  function slider(
    key: 'size' | 'spacing' | 'width',
    label: string,
    min: number,
    max: number,
    step: number,
  ) {
    return (
      <label>
        {label} · {prefs[key]}
        {key === 'spacing' ? '' : ' px'}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={prefs[key]}
          onChange={(e) =>
            setPreferences({ ...prefs, [key]: e.target.valueAsNumber })
          }
        />
      </label>
    );
  }
  return (
    <Dialog title="Reader settings" onClose={close}>
      <div className="reader-settings">
        <fieldset>
          <legend>Font family</legend>
          <Segment
            options={[
              ['Serif', 'Serif'],
              ['Onest', 'Onest'],
              ['Mono', 'Mono'],
            ]}
            value={prefs.font}
            onChange={(font) => setPreferences({ ...prefs, font })}
          />
        </fieldset>
        {slider('size', 'Font size', 16, 32, 1)}
        {slider('spacing', 'Line height', 1.3, 2.2, 0.05)}
        {slider('width', 'Content width', 520, 960, 20)}
        <fieldset>
          <legend>Page theme</legend>
          <Segment
            options={[
              ['Auto', 'Auto'],
              ['Paper', 'Paper'],
              ['Night', 'Night'],
            ]}
            value={prefs.theme}
            onChange={(theme) => setPreferences({ ...prefs, theme })}
          />
        </fieldset>
        <div className="form-actions">
          <button
            className="btn soft"
            onClick={() => setPreferences(initialPreferences)}
          >
            Reset
          </button>
          <button className="btn" onClick={close}>
            Done
          </button>
        </div>
      </div>
    </Dialog>
  );
}
