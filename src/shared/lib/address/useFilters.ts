import { useLocation, useSearchParams, type Location } from 'react-router';

interface Step {
  step: string;
}

// Filters of a list that live in the address, so Back returns to the same list. `own`
// are the parameters that belong to an open item and not to the list.
export function useFilters(...own: string[]) {
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation() as Location<Step | null>;
  // A change of the filters is a step of its own for the router. It remembers the
  // one before it, so the focus stays in the filter.
  const step = state?.step ?? key;

  const filters = new URLSearchParams(params);
  for (const name of own) filters.delete(name);

  const change = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(patch))
      if (value) next.set(name, value);
      else next.delete(name);
    void setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true, // the field shows what the address says
      state: { step } satisfies Step,
    });
  };
  // `kept` is the query of the list alone, `step` is for useReveal().
  return { params, kept: filters.toString(), step, change };
}
