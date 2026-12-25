interface Props<T extends string | number> {
  label?: string; // not needed inside a fieldset with a legend
  options: readonly (readonly [value: T, name: string])[];
  value: T | undefined;
  onChange: (value: T) => void;
}

// A choice of one of a few options
export function Segment<T extends string | number>(props: Props<T>) {
  return (
    <div
      className="segment"
      role={props.label ? 'group' : undefined}
      aria-label={props.label}
    >
      {props.options.map(([value, name]) => (
        <button
          type="button"
          key={value}
          aria-pressed={value === props.value}
          onClick={() => props.onChange(value)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
