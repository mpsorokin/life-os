import { useState } from 'react';
import {
  initialPreferences,
  notebook,
  presets,
  ranges,
  updateAppearance,
  type DocumentInfo,
  type Preferences,
  type ReadingState,
} from '@/entities/reading/index.ts';
import { isSame } from '@/shared/lib/index.ts';
import { Dialog, Icon, Segment } from '@/shared/ui/index.ts';
import { fixedWeight, sampleText, sheetProps } from '../model/appearance.ts';
import { Details } from './Details.tsx';
import {
  FontGallery,
  PaperGallery,
  StyleGallery,
  type Controls,
} from './ReaderGallery.tsx';
import './reader-settings.css';

export type Excerpt = { heading?: string; paragraphs: string[] };
type PreviewProps = { doc: DocumentInfo; prefs: Preferences; sample: Excerpt };
function Preview({ doc, prefs, sample }: PreviewProps) {
  const [title, sentence] = sampleText(doc.language);
  return (
    <div className="reader-preview" aria-label="Live preview" role="region">
      <div {...sheetProps(prefs)} lang={doc.language}>
        <header>
          <Details doc={doc} />
          <h1>{doc.title}</h1>
        </header>
        <h2>{sample.heading || title}</h2>
        <div className="reader-prose">
          <p>{sample.paragraphs[0] ?? sentence}</p>
          <p>{sample.paragraphs[1] ?? sentence}</p>
        </div>
        <blockquote>
          <mark>{title}</mark> · {sentence}
        </blockquote>
      </div>
    </div>
  );
}

function Slider({
  field,
  prefs,
  change,
}: Controls & { field: keyof typeof ranges }) {
  const [label, min, max, step, unit] = ranges[field];
  const value = prefs[field];
  return (
    <div className="reader-slider">
      <label>
        <span className="reader-row">
          {label}
          <span>
            {value} {unit}
          </span>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(event) => change({ [field]: event.target.valueAsNumber })}
        />
      </label>
      <button
        className="icon-button"
        aria-label={'Reset ' + label}
        disabled={value === initialPreferences[field]}
        onClick={() => change({ [field]: initialPreferences[field] })}
      >
        <Icon name="rotate-ccw" />
      </button>
    </div>
  );
}

function Typography({ prefs, change }: Controls) {
  return (
    <>
      {(['size', 'spacing', 'tracking', 'paragraph', 'headings'] as const).map(
        (field) => (
          <Slider key={field} field={field} prefs={prefs} change={change} />
        ),
      )}
      {!fixedWeight(prefs.font) && (
        <fieldset>
          <legend>Font weight</legend>
          <Segment
            options={[
              [400, 'Regular'],
              [700, 'Bold'],
            ]}
            value={prefs.weight}
            onChange={(weight) => change({ weight })}
          />
        </fieldset>
      )}
      <fieldset>
        <legend>Alignment</legend>
        <Segment
          options={[
            ['Left', 'Left'],
            ['Justify', 'Justify'],
          ]}
          value={prefs.align}
          onChange={(align) => change({ align })}
        />
      </fieldset>
      <label className="form-check">
        <input
          type="checkbox"
          checked={prefs.indent}
          onChange={() => change({ indent: !prefs.indent })}
        />
        Indent first line
      </label>
    </>
  );
}

function Binding({ prefs, change }: Controls) {
  const binding = [
    ['Off', 'Off'],
    ['Left', 'Left'],
    ['Right', 'Right'],
  ] as const;
  return (
    <div className="reader-binding">
      {' '}
      <fieldset>
        <legend>Red margin</legend>
        <Segment
          options={binding}
          value={prefs.margin}
          onChange={(margin) => change({ margin })}
        />
      </fieldset>
      <fieldset>
        <legend>Binder holes</legend>
        <Segment
          options={binding}
          value={prefs.holes}
          onChange={(holes) => change({ holes })}
        />
      </fieldset>
    </div>
  );
}

function Layout({ prefs, change }: Controls) {
  const toggle = (
    field: 'ruling' | 'border' | 'shadow' | 'dropCap' | 'separators',
    label: string,
  ) => (
    <label className="form-check">
      <input
        type="checkbox"
        checked={prefs[field]}
        onChange={() => change({ [field]: !prefs[field] })}
      />
      {label}
    </label>
  );
  return (
    <>
      <Slider field="width" prefs={prefs} change={change} />
      <Slider field="padding" prefs={prefs} change={change} />
      {notebook(prefs.theme) ? (
        <>
          <Binding prefs={prefs} change={change} />
          {toggle('ruling', 'Show ruling')}
        </>
      ) : (
        <>
          <fieldset>
            <legend>Columns on wide pages</legend>
            <Segment
              value={prefs.columns}
              options={[
                [1, 'One'],
                [2, 'Two'],
                [3, 'Three'],
              ]}
              onChange={(columns) => change({ columns })}
            />
          </fieldset>
          {prefs.columns > 1 && (
            <Slider field="gap" prefs={prefs} change={change} />
          )}
          {toggle('dropCap', 'Drop cap')}
          {toggle('separators', 'Editorial separators')}
        </>
      )}
      {toggle('border', 'Page border')}
      {toggle('shadow', 'Page shadow')}
    </>
  );
}

const tabs = [
  ['Styles', 'Styles'],
  ['Paper', 'Paper'],
  ['Fonts', 'Fonts'],
  ['Text', 'Text'],
  ['Layout', 'Layout'],
] as const;
export default function ReaderSettings({
  prefs,
  doc,
  state,
  sample,
  close,
}: PreviewProps & { state: ReadingState; close: () => void }) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('Styles');
  const scoped = Boolean(state.overrides[doc.id]);
  function change(patch: Partial<Preferences>) {
    const next = { ...prefs, ...patch };
    updateAppearance(
      scoped
        ? { overrides: { ...state.overrides, [doc.id]: next } }
        : { preferences: next },
    );
  }
  function toggleScope() {
    const overrides = { ...state.overrides };
    if (scoped) delete overrides[doc.id];
    else overrides[doc.id] = prefs;
    updateAppearance({ overrides });
  }
  const selected =
    [...state.styles, ...presets].find((style) => isSame(style.prefs, prefs))
      ?.name ?? 'Custom';
  const gallery = { prefs, change, language: doc.language };
  return (
    <Dialog title="Reader settings" onClose={close}>
      <div className="reader-settings">
        <div className="reader-stage">
          <Preview prefs={prefs} doc={doc} sample={sample} />
          <div className="reader-caption">
            <strong>{selected}</strong>
            <span>
              {prefs.font} · {prefs.size} px
            </span>
          </div>
        </div>
        <div className="reader-controls">
          <Segment
            label="Appearance settings"
            options={tabs}
            value={tab}
            onChange={setTab}
          />
          <div className="reader-options" key={tab}>
            {tab === 'Styles' && (
              <StyleGallery
                {...gallery}
                styles={state.styles}
                selected={selected}
              />
            )}
            {tab === 'Paper' && (
              <>
                {notebook(prefs.theme) && (
                  <Binding prefs={prefs} change={change} />
                )}
                <PaperGallery {...gallery} />
              </>
            )}
            {tab === 'Fonts' && <FontGallery {...gallery} />}
            {tab === 'Text' && <Typography prefs={prefs} change={change} />}
            {tab === 'Layout' && <Layout prefs={prefs} change={change} />}
          </div>
        </div>
        <div className="reader-actions">
          <label className="form-check">
            <input type="checkbox" checked={scoped} onChange={toggleScope} />
            Only this document
          </label>
          <button
            className="btn soft"
            onClick={() => change(initialPreferences)}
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
