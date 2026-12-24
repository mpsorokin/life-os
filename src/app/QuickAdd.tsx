import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  DIRECTIONS,
  parseQuick,
  saveTask,
} from '@/entities/planner/index.ts';
import {
  dayAndMonth,
  shortDate,
  toDay,
  uid,
  useNow,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

// Быстрый ввод дела с любой страницы. Ctrl+K или ⌘K ставит курсор сюда.
export default function QuickAdd() {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const today = toDay(useNow());
  const parsed = parseQuick(text, today);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyK') return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!parsed.title) return;
    const when = parsed.date ? dayAndMonth(parsed.date) : 'без даты';
    changePlanner(
      (planner) => saveTask(planner, { ...parsed, id: uid(), done: false }),
      `Добавлено: ${parsed.title}, ${when}`,
    );
    setText('');
  };

  return (
    <form className="quick" onSubmit={submit}>
      <Icon name="plus" />
      <input
        ref={input}
        aria-label="Быстро добавить дело"
        placeholder="Зал вт 19:00"
        enterKeyHint="done"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {parsed.title && (
        <div
          className="quick-hint tinted"
          style={color(DIRECTIONS[parsed.dir].color)}
        >
          <b>{parsed.title}</b>
          <span>
            <i className="dot" />
            {[
              DIRECTIONS[parsed.dir].name,
              parsed.date ? shortDate(parsed.date) : 'без даты',
              parsed.time,
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
          <button type="submit" className="btn dark">
            Добавить
          </button>
        </div>
      )}
    </form>
  );
}
