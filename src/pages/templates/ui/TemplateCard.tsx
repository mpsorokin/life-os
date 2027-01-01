import {
  archiveTemplate,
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
import { counted, WEEKDAY_LABELS } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { TemplateActions } from '@/widgets/template-actions/index.ts';

interface Props {
  planner: Planner;
  template: Template;
  onUse: () => void;
  onEdit: () => void;
  selected: boolean;
  onSelect: () => void;
}

function DayItems({ items }: { items: DayTemplate['items'] }) {
  return (
    <ul className="template-items">
      {items.map((item) => (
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
  return (
    <li className="card tile">
      <div
        className="template-row"
        data-picked={(!archived && props.selected) || undefined}
      >
        <div className="template-top">
          <div>
            <h3>
              {archived ? (
                name
              ) : (
                <button
                  className="template-select"
                  type="button"
                  aria-pressed={props.selected}
                  onClick={props.onSelect}
                >
                  <Icon
                    name={template.kind === 'day' ? 'sun' : 'calendar-days'}
                  />
                  {name}
                </button>
              )}
            </h3>
            <p className="muted">{summaryOf(planner, template)}</p>
          </div>
          {!archived && (
            <button
              type="button"
              className="btn"
              aria-label={'Use: ' + name}
              onClick={onUse}
            >
              Use
            </button>
          )}
        </div>
        <div className="form-actions tile-foot">
          <TemplateActions
            id={id}
            name={name}
            archived={archived}
            onEdit={onEdit}
            archive={archiveTemplate}
            copy={copyTemplate}
            remove={removeTemplate}
          />
        </div>
      </div>
      <div
        className="template-example"
        data-hidden={(!archived && !props.selected) || undefined}
      >
        {!archived && <b>{name}</b>}
        {template.kind === 'day' ? (
          <DayItems items={template.items} />
        ) : (
          <WeekItems planner={planner} template={template} />
        )}
      </div>
    </li>
  );
}
