import { Icon } from './Icon.tsx';

interface Props {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  onReset: () => void;
  nextDisabled?: boolean;
}

export function WeekSwitch(props: Props) {
  return (
    <div className="segment">
      <button
        type="button"
        aria-label="Прошлая неделя"
        onClick={props.onPrevious}
      >
        <Icon name="chevron-left" />
      </button>
      <button type="button" onClick={props.onReset}>
        {props.label}
      </button>
      <button
        type="button"
        aria-label="Следующая неделя"
        disabled={props.nextDisabled}
        onClick={props.onNext}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  );
}
