import type {
  DayDraft,
  DayPlan,
  DayTemplate,
  ItemEdit,
  Planner,
} from '@/entities/planner/index.ts';
import { withEdit } from '../model.ts';
import { DraftList } from './DraftList.tsx';
import Optional from './Optional.tsx';
import Unplaced from './Unplaced.tsx';
import './startDay.css';

interface Props {
  planner: Planner;
  template: DayTemplate;
  plan: DayPlan;
  draft: DayDraft;
  onEdits: (edits: Record<string, ItemEdit>) => void;
}

// What differs from the template on one day, for a draft of several days
export function DraftEditor(props: Props) {
  const { planner, template, plan, draft, onEdits } = props;
  const { day, start, edits } = plan;
  const onEdit = (item: string, edit: ItemEdit | null) =>
    onEdits(withEdit(edits, item, edit));
  return (
    <>
      <Optional {...{ template, draft, edits, onEdit }} />
      <Unplaced {...{ draft, edits, onEdit }} />
      <DraftList {...{ planner, day, start, draft, edits, onEdit }} />
    </>
  );
}
