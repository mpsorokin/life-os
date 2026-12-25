import {
  archiveTemplate,
  changeWithUndo,
  copyTemplate,
  DIRECTIONS,
  findDayTemplate,
  lengthLabel,
  removeTemplate,
  templateMinutes,
  whenOfItem,
  type DayTemplate,
  type Planner,
  type Template,
  type WeekTemplate,
} from '@/entities/planner/index.ts';
import { counted, uid, WEEKDAY_LABELS } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  template: Template;
  onUse: () => void;
  onEdit: () => void;
}

const SHOWN = 5;

function DayItems({ items }: { items: DayTemplate['items'] }) {
  return (
    <ul className="template-items">
      {items.slice(0, SHOWN).map((item) => (
        <li
          key={item.id}
          className="tinted"
          style={color(DIRECTIONS[item.dir].color)}
        >
          <i className="dot" />
          <span>
            {item.title}
            <small>
              {[
                whenOfItem(item),
                item.minutes > 0 && lengthLabel(item.minutes),
                item.optional && 'if there is time',
              ]
                .filter(Boolean)
                .join(', ')}
            </small>
          </span>
        </li>
      ))}
      {items.length > SHOWN && (
        <li className="muted">and {items.length - SHOWN} more</li>
      )}
    </ul>
  );
}

function WeekItems(props: { planner: Planner; template: WeekTemplate }) {
  const { planner, template } = props;
  return (
    <ul className="template-items">
      {template.days.map((id, i) => {
        const name = findDayTemplate(planner, id)?.name;
        return (
          name && (
            <li key={WEEKDAY_LABELS[i]}>
              <span>
                <b>{WEEKDAY_LABELS[i]}</b> {name}
              </span>
            </li>
          )
        );
      })}
    </ul>
  );
}

const summaryOf = (planner: Planner, template: Template) =>
  template.kind === 'day'
    ? `${counted(template.items.length, 'item')}, ${lengthLabel(templateMinutes(template))}`
    : [
        counted(
          template.days.filter((id) => findDayTemplate(planner, id)).length,
          'day',
        ),
        template.results.length > 0 &&
          counted(template.results.length, 'result'),
      ]
        .filter(Boolean)
        .join(', ');

export default function TemplateCard(props: Props) {
  const { planner, template, onUse, onEdit } = props;
  const { id, name, archived } = template;
  const act = (label: string, onClick: () => void) => (
    <button
      type="button"
      className="btn soft"
      aria-label={`${label}: ${name}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
  return (
    <li className="card template">
      <div>
        <h3>{name}</h3>
        <p className="muted">{summaryOf(planner, template)}</p>
      </div>
      {template.kind === 'day' ? (
        <DayItems items={template.items} />
      ) : (
        <WeekItems planner={planner} template={template} />
      )}
      <div className="template-actions">
        {archived ? (
          <>
            {act('Bring back', () =>
              changeWithUndo(
                (p) => archiveTemplate(p, id, false),
                `“${name}” is back in the library`,
              ),
            )}
            {act('Delete', () =>
              changeWithUndo(
                (p) => removeTemplate(p, id),
                `Template “${name}” deleted`,
              ),
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn"
              aria-label={`Use: ${name}`}
              onClick={onUse}
            >
              Use
            </button>
            {act('Edit', onEdit)}
            <button
              type="button"
              className="icon-button"
              title="Duplicate"
              aria-label={`Duplicate: ${name}`}
              onClick={() =>
                changeWithUndo(
                  (p) => copyTemplate(p, id, uid),
                  `“${name}” duplicated`,
                )
              }
            >
              <Icon name="copy" />
            </button>
            <button
              type="button"
              className="icon-button"
              title="Archive"
              aria-label={`Archive: ${name}`}
              onClick={() =>
                changeWithUndo(
                  (p) => archiveTemplate(p, id, true),
                  `“${name}” moved to the archive`,
                )
              }
            >
              <Icon name="archive" />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
