import { Link } from 'react-router';
import { pathTo } from '@/shared/config/index.ts';
import { Icon } from '@/shared/ui/index.ts';

// The reports of a day. One ahead has none yet.
export default function SummaryLinks(props: { day: string; today: string }) {
  const { day, today } = props;
  if (day > today) return null;
  return (
    <div className="summary-links">
      <Link className="add" title="Insights" to={pathTo.insights('7', day)}>
        <Icon name="chart" />
        Insights
      </Link>
      <Link className="add" title="Day report" to={pathTo.insights('day', day)}>
        <Icon name="file-text" />
        Day report
      </Link>
    </div>
  );
}
