import { Icon } from './Icon.tsx';

interface Props {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  onReset: () => void;
  nextDisabled?: boolean;
  names?: [previous: string, next: string];
}

export function WeekSwitch(props: Props) {
  const [previous, next] = props.names ?? [
    'Прошлая неделя',
    'Следующая неделя',
  ];
  return (
    <div className="segment">
      <button type="button" aria-label={previous} onClick={props.onPrevious}>
        <Icon name="chevron-left" />
      </button>
      <button type="button" onClick={props.onReset}>
        {props.label}
      </button>
      <button
        type="button"
        aria-label={next}
        disabled={props.nextDisabled}
        onClick={props.onNext}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  );
}
