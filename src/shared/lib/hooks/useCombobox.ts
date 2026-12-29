import { useEffect, useId, useState, type KeyboardEvent } from 'react';

interface Options {
  count: number; // how many there are to choose from
  isFirstChosen: boolean; // before the arrows are used
  start?: number; // chosen when the list appears. -1: nothing
  onEnter: (active: number) => void; // -1: nothing is chosen
}

// A field with a list under it. The focus stays in the field, arrows go round the list,
// Enter takes the chosen one.
export function useCombobox({
  count,
  isFirstChosen,
  start = -1,
  onEnter,
}: Options) {
  const listId = useId();
  const [chosen, setChosen] = useState(start);
  const active = Math.min(
    isFirstChosen ? Math.max(chosen, 0) : chosen,
    count - 1,
  );
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = active < 0 ? undefined : optionId(active);

  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && count > 0) {
      event.preventDefault();
      setChosen(
        active < 0 && step < 0 ? count - 1 : (active + step + count) % count,
      );
    }
    // Enter also ends a word in some input methods.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onEnter(active);
  };

  return {
    listId,
    active,
    choose: setChosen, // -1 after the text has changed
    fieldProps: {
      type: 'text',
      role: 'combobox',
      'aria-expanded': count > 0,
      'aria-controls': listId,
      'aria-activedescendant': activeId,
      'aria-autocomplete': 'list',
      autoComplete: 'off',
      onKeyDown,
    } as const,
    optionProps: (index: number) =>
      ({
        id: optionId(index),
        role: 'option',
        'aria-selected': index === active,
      }) as const,
  };
}
