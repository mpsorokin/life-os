type Checks<T> = { [K in keyof T]: (value: unknown) => boolean };

// Settings from the device: keeps the fields that pass their check and takes
// the rest from the defaults, so a new field needs no migration.
export function readFields<T extends object>(
  raw: unknown,
  defaults: T,
  checks: Checks<T>,
): T {
  if (typeof raw !== 'object' || raw === null) return defaults;
  const stored = raw as Record<keyof T, unknown>;
  const result = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = stored[key];
    if (checks[key](value)) result[key] = value as T[typeof key];
  }
  return result;
}

export const oneOf =
  (...values: unknown[]) =>
  (value: unknown) =>
    values.includes(value);

export const isBoolean = (value: unknown) => typeof value === 'boolean';
export const isText = (value: unknown) => typeof value === 'string';
