import { useEffect, useState } from 'react';
import {
  focusOn,
  lengthLabel,
  type Planner,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import {
  finishTimer,
  idleTimer,
  leftOf,
  LENGTHS,
  pauseTimer,
  startTimer,
  timerStore,
} from '../model.ts';
import './focusCard.css';

const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function FocusCard({
  planner,
  today,
}: {
  planner: Planner;
  today: string;
}) {
  const timer = useStoredValue(timerStore);
  const [now, setNow] = useState(() => Date.now());
  const running = timer.endsAt !== null;
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [running]);

  const total = timer.length * 60_000;
  const left = Math.min(total, leftOf(timer, now));
  const spent = focusOn(planner, today);
  return (
    <section className="card focus" style={shareStyle(1 - left / total)}>
      <div className="card-top">
        <h2>Фокус</h2>
        <span>
          {spent > 0 ? `${lengthLabel(spent)} сегодня` : 'Без отвлечений'}
        </span>
      </div>
      <div className="focus-main">
        <b role="timer" aria-label={`Осталось ${clock(left)}`}>
          {clock(left)}
        </b>
        <button
          type="button"
          className="focus-play"
          aria-label={running ? 'Пауза' : 'Начать фокус'}
          onClick={() => {
            setNow(Date.now());
            if (running) pauseTimer();
            else startTimer();
          }}
        >
          <Icon name={running ? 'pause' : 'play'} />
        </button>
      </div>
      <i className="focus-bar" />
      {timer.id ? (
        <button type="button" className="add" onClick={finishTimer}>
          <Icon name="check" />
          Закончить и записать
        </button>
      ) : (
        <div className="segment" role="group" aria-label="Сколько минут">
          {LENGTHS.map((length) => (
            <button
              type="button"
              key={length}
              aria-pressed={timer.length === length}
              onClick={() => timerStore.set(idleTimer(length))}
            >
              {length} мин
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
