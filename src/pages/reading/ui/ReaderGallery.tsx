import { useState } from 'react';
import {
  fontGroups,
  initialPreferences,
  inks,
  papers,
  presets,
  updateAppearance,
  type Preferences,
  type Preset,
} from '@/entities/reading/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import {
  fontFamily,
  sampleText,
  sheetProps,
  webFont,
} from '../model/appearance.ts';

export type Controls = {
  prefs: Preferences;
  change: (patch: Partial<Preferences>) => void;
};
function MiniPage({
  prefs,
  name,
  selected,
  apply,
  language,
}: {
  prefs: Preferences;
  name: string;
  selected: boolean;
  apply: () => void;
  language: string;
}) {
  const [title] = sampleText(language);
  const url = webFont(prefs.font);
  return (
    <button
      className="reader-choice"
      aria-label={name}
      aria-pressed={selected}
      onClick={apply}
    >
      {url && <link rel="stylesheet" href={url} referrerPolicy="no-referrer" />}
      <div className="reader-mini" aria-hidden="true">
        <div
          {...sheetProps({
            ...prefs,
            size: 23,
            spacing: 1.55,
            padding: 20,
            dropCap: false,
          })}
          lang={language}
        >
          <div className="reader-prose">
            <p>{title}</p>
          </div>
          <span className="reader-mini-lines" />
        </div>
      </div>
      <span>{name}</span>
    </button>
  );
}

export function PaperGallery({
  prefs,
  change,
  language,
}: Controls & { language: string }) {
  return (
    <>
      <fieldset>
        <legend>Paper style</legend>
        <div className="reader-grid">
          {papers.map((theme) => (
            <MiniPage
              key={theme}
              prefs={{
                ...initialPreferences,
                theme,
                margin: prefs.margin,
                holes: prefs.holes,
                ruling: prefs.ruling,
              }}
              language={language}
              name={theme === 'Paper' ? 'Cream' : theme}
              selected={theme === prefs.theme}
              apply={() => change({ theme })}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Ink color · {prefs.ink}</legend>
        <div className="reader-inks" data-swatch={prefs.theme}>
          {Object.entries(inks).map(([name, value]) => (
            <button
              key={name}
              title={name}
              aria-label={name + ' ink'}
              aria-pressed={prefs.ink === name}
              onClick={() => change({ ink: name as Preferences['ink'] })}
            >
              <span style={{ background: value }}>
                {name === 'Auto' && 'A'}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}

export function FontGallery({
  prefs,
  change,
  language,
}: Controls & { language: string }) {
  const [group, setGroup] = useState('All');
  const [title, sentence] = sampleText(language);
  return (
    <>
      <div className="chips" role="group" aria-label="Font category">
        {['All', ...Object.keys(fontGroups)].map((name) => (
          <button
            key={name}
            aria-pressed={group === name}
            onClick={() => setGroup(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="reader-grid reader-fonts">
        {Object.entries(fontGroups)
          .filter(([name]) => group === 'All' || group === name)
          .flatMap(([name, fonts]) =>
            fonts.map((font) => {
              const url = webFont(font);
              return (
                <button
                  className="reader-choice"
                  key={font}
                  aria-label={font}
                  aria-pressed={font === prefs.font}
                  onClick={() => change({ font })}
                >
                  {url && (
                    <link
                      rel="stylesheet"
                      href={url}
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <span>{font}</span>
                  <small>{name}</small>
                  <span
                    className="reader-font-example"
                    lang={language}
                    style={{ fontFamily: fontFamily(font) }}
                  >
                    <b>{title}</b>
                    {sentence}
                  </span>
                </button>
              );
            }),
          )}
      </div>
    </>
  );
}

function StyleName({
  styles,
  index,
  prefs,
  close,
}: {
  styles: Preset[];
  index: number;
  prefs: Preferences;
  close: () => void;
}) {
  const [name, setName] = useState(styles[index]?.name ?? '');
  const duplicate = [...styles, ...presets].some(
    (style, i) =>
      i !== index && style.name.toLowerCase() === name.trim().toLowerCase(),
  );
  return (
    <form
      className="reader-name"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || duplicate) return;
        const next = [...styles];
        next[index < 0 ? styles.length : index] = {
          name: name.trim(),
          prefs: styles[index]?.prefs ?? prefs,
        };
        updateAppearance({ styles: next });
        close();
      }}
    >
      <label>
        Style name
        <input
          value={name}
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      {duplicate && <small>Choose a different name.</small>}
      <div className="form-actions">
        <button className="btn" disabled={!name.trim() || duplicate}>
          {index < 0 ? 'Save' : 'Rename'}
        </button>
        <button className="btn soft" type="button" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function StyleGallery({
  prefs,
  change,
  language,
  styles,
  selected,
}: Controls & { language: string; styles: Preset[]; selected: string }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const card = (style: Preset) => (
    <MiniPage
      key={style.name}
      name={style.name}
      prefs={style.prefs}
      language={language}
      selected={selected === style.name}
      apply={() => change(style.prefs)}
    />
  );
  return (
    <>
      <div className="reader-row">
        <strong>Reading presets</strong>
        {editing === null && (
          <button
            className="reading-link"
            onClick={() => {
              setDeleting(null);
              setEditing(-1);
            }}
          >
            Save current style
          </button>
        )}
      </div>
      {editing !== null && (
        <StyleName
          key={editing}
          styles={styles}
          index={editing}
          prefs={prefs}
          close={() => setEditing(null)}
        />
      )}
      {styles.map((style, i) => (
        <div className="reader-saved" key={style.name}>
          {card(style)}
          {deleting === i ? (
            <>
              <button
                className="reading-link"
                onClick={() => {
                  updateAppearance({
                    styles: styles.filter((s) => s !== style),
                  });
                  setDeleting(null);
                }}
              >
                Delete
              </button>
              <button
                className="reading-link"
                onClick={() => setDeleting(null)}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                className="icon-button"
                disabled={editing !== null}
                aria-label={'Rename ' + style.name}
                onClick={() => {
                  setDeleting(null);
                  setEditing(i);
                }}
              >
                <Icon name="pencil" />
              </button>
              <button
                className="icon-button"
                disabled={editing !== null}
                aria-label={'Delete ' + style.name}
                onClick={() => setDeleting(i)}
              >
                <Icon name="trash-2" />
              </button>
            </>
          )}
        </div>
      ))}
      <div className="reader-grid">{presets.map(card)}</div>
    </>
  );
}
