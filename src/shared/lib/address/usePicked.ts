import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { useReveal } from './useReveal.ts';

// An item asked for in the address (?name=id, search leads there) and shown, or
// another one picked by hand until the address changes
export function usePicked(name: string) {
  const { key } = useLocation();
  const asked = useSearchParams()[0].get(name);
  const [picked, setPicked] = useState<{ key: string; id: string } | null>(
    null,
  );
  useReveal(asked, key);
  return {
    asked,
    id: picked?.key === key ? picked.id : asked,
    pick: (id: string) => setPicked({ key, id }),
  };
}
