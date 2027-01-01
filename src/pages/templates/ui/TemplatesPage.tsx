import { useState, type CSSProperties } from 'react';
import {
  dayTemplates,
  usePlanner,
  weekTemplates,
  type DayTemplate,
  type Template,
  type WeekTemplate,
} from '@/entities/planner/index.ts';
import { SaveDay, StartDay } from '@/features/start-day/index.ts';
import { counted, useDayParam } from '@/shared/lib/index.ts';
import { Fold, Icon } from '@/shared/ui/index.ts';
import { PlannerHead } from '@/widgets/section-tabs/index.ts';
import ApplyWeek from './ApplyWeek.tsx';
import DayEditor from './DayEditor.tsx';
import TemplateCard from './TemplateCard.tsx';
import WeekEditor from './WeekEditor.tsx';
import './templates.css';

type Open =
  | { kind: 'day'; template: DayTemplate | null } // null: a new one
  | { kind: 'week'; template: WeekTemplate | null }
  | { kind: 'use'; template: Template }
  | { kind: 'save' };

// The library: what a day or a week can be planned by
export default function TemplatesPage() {
  const { today, day: asked } = useDayParam();
  const planner = usePlanner(today);
  const [open, setOpen] = useState<Open | null>(null);
  const [picked, setPicked] = useState<
    Partial<Record<Template['kind'], string>>
  >({});
  const close = () => setOpen(null);
  const day = asked < today ? today : asked;
  const isActive = ({ archived }: Template) => !archived;
  const days = dayTemplates(planner).filter(isActive);
  const weeks = weekTemplates(planner).filter(isActive);
  const archived = planner.templates.filter((template) => !isActive(template));
  const cards = (templates: Template[]) => {
    const first = templates[0];
    if (!first) return null;
    const selected =
      templates.find((item) => item.id === picked[first.kind]) ?? first;
    return (
      <ul
        className={first.archived ? 'tile-grid' : 'template-list'}
        style={{ '--count': templates.length } as CSSProperties}
      >
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            planner={planner}
            template={template}
            selected={template === selected}
            onSelect={() =>
              setPicked((before) => ({
                ...before,
                [template.kind]: template.id,
              }))
            }
            onUse={() => setOpen({ kind: 'use', template })}
            onEdit={() =>
              setOpen(
                template.kind === 'day'
                  ? { kind: 'day', template }
                  : { kind: 'week', template },
              )
            }
          />
        ))}
      </ul>
    );
  };

  return (
    <>
      <PlannerHead
        planner={planner}
        title="Templates"
        focusable
        about="Edits here leave existing plans unchanged."
      />
      <section aria-label="Templates of days">
        <div className="templates-head">
          <h2>Days</h2>
          <button
            type="button"
            className="add"
            onClick={() => setOpen({ kind: 'day', template: null })}
          >
            <Icon name="plus" />
            New day
          </button>
          <button
            type="button"
            className="add"
            onClick={() => setOpen({ kind: 'save' })}
          >
            <Icon name="calendar-days" />
            Save a planned day
          </button>
        </div>
        {days.length === 0 && (
          <p className="muted">
            Nothing here yet. Describe a day, or save one that is planned.
          </p>
        )}
        {cards(days)}
      </section>
      <section aria-label="Templates of weeks">
        <div className="templates-head">
          <h2>Weeks</h2>
          <button
            type="button"
            className="add"
            onClick={() => setOpen({ kind: 'week', template: null })}
          >
            <Icon name="plus" />
            New week
          </button>
        </div>
        {weeks.length === 0 && (
          <p className="muted">
            A week puts together templates of its days and results without a
            day.
          </p>
        )}
        {cards(weeks)}
      </section>
      {archived.length > 0 && (
        <Fold
          title={`Archive, ${counted(archived.length, 'template')}`}
          className="tile-archive"
        >
          {() => cards(archived)}
        </Fold>
      )}

      {open?.kind === 'day' && (
        <DayEditor template={open.template} today={today} onClose={close} />
      )}
      {open?.kind === 'week' && (
        <WeekEditor template={open.template} today={today} onClose={close} />
      )}
      {open?.kind === 'save' && (
        <SaveDay day={asked} today={today} onClose={close} />
      )}
      {open?.kind === 'use' &&
        (open.template.kind === 'day' ? (
          <StartDay
            day={day}
            today={today}
            template={open.template.id}
            onClose={close}
          />
        ) : (
          <ApplyWeek
            template={open.template}
            day={day}
            today={today}
            onClose={close}
          />
        ))}
    </>
  );
}
