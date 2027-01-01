import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { isSame, unsavedStore } from '@/shared/lib/index.ts';
import { Dialog, Icon, IconButton, showToast } from '@/shared/ui/index.ts';
import AboutSection from './AboutSection.tsx';
import AppearanceSection from './AppearanceSection.tsx';
import CalendarSection from './CalendarSection.tsx';
import CourseSection from './CourseSection.tsx';
import DataSection from './DataSection.tsx';
import {
  draftError,
  readDraft,
  saveDraft,
  type SectionProps,
} from './draft.ts';
import FocusSection from './FocusSection.tsx';
import NotificationsSection from './NotificationsSection.tsx';
import ProfileSection from './ProfileSection.tsx';
import { SECTION_IDS, SETTINGS, type SectionId } from './sections.ts';
import ShortcutsSection from './ShortcutsSection.tsx';
import './settings.css';

const FORMS = {
  profile: ProfileSection,
  appearance: AppearanceSection,
  calendar: CalendarSection,
  focus: FocusSection,
  notifications: NotificationsSection,
  course: CourseSection,
};
const PAGES = {
  shortcuts: ShortcutsSection,
  about: AboutSection,
};

const isForm = (id: SectionId): id is keyof typeof FORMS => id in FORMS;

interface Props {
  start: SectionId | null; // null: the list of sections on a phone
  onClose: () => void;
}

// Wide screens show the sections on the left. On a phone there is either the
// list or one section with a way back (settings.css).
export default function SettingsDialog({ start, onClose }: Props) {
  const [before] = useState(readDraft);
  const [draft, setDraft] = useState(before);
  const [chosen, setChosen] = useState(start);
  const shown = chosen ?? 'appearance';
  const list = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const left = useRef<SectionId | null>(null);

  // On a phone the pressed button is gone, so the focus moves along.
  useEffect(() => {
    if (chosen === null)
      list.current
        ?.querySelector<HTMLElement>(`[data-section='${left.current}']`)
        ?.focus();
    else if (list.current?.offsetParent === null) title.current?.focus();
  }, [chosen]);

  const [busy, setBusy] = useState(false);
  const patch: SectionProps['patch'] = (change) =>
    setDraft((latest) => ({
      ...latest,
      ...(typeof change === 'function' ? change(latest) : change),
    }));
  const changed = !isSame(draft, before);
  const error = draftError(draft);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!changed || error || busy) return;
    saveDraft(draft, before);
    onClose();
    showToast(
      unsavedStore.get().length > 0
        ? 'The settings apply only until this tab is closed'
        : 'Settings saved',
    );
  };

  const Page = isForm(shown) || shown === 'data' ? null : PAGES[shown];
  const Form = isForm(shown) ? FORMS[shown] : null;
  return (
    <Dialog title="Settings" onClose={onClose}>
      <form
        className="settings"
        data-page={shown}
        data-list={chosen === null || undefined}
        noValidate
        onSubmit={submit}
      >
        <nav ref={list} aria-label="Settings">
          {SECTION_IDS.map((id) => (
            <button
              type="button"
              key={id}
              data-section={id}
              aria-current={id === shown ? 'true' : undefined}
              onClick={() => setChosen(id)}
            >
              <Icon name={SETTINGS[id].icon} />
              {SETTINGS[id].label}
              <Icon name="chevron-right" />
            </button>
          ))}
        </nav>
        <section aria-labelledby="settings-title" key={shown}>
          <div className="settings-title">
            <IconButton
              icon="chevron-left"
              label="Back"
              onClick={() => {
                left.current = chosen;
                setChosen(null);
              }}
            />
            <h3 id="settings-title" ref={title} tabIndex={-1}>
              {SETTINGS[shown].label}
            </h3>
          </div>
          {Form && <Form draft={draft} patch={patch} onBusy={setBusy} />}
          {Page && <Page />}
          {shown === 'data' && (
            <DataSection onOpen={setChosen} onClose={onClose} />
          )}
        </section>
        {(changed || isForm(shown)) && (
          <footer data-changed={changed || undefined}>
            {error && <p role="alert">{error}</p>}
            <button type="button" className="btn soft" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn"
              disabled={!changed || error !== null || busy}
            >
              Save
            </button>
          </footer>
        )}
      </form>
    </Dialog>
  );
}
