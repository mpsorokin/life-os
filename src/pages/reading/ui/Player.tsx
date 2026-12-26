import type { CSSProperties } from 'react';
import { speeds, type Speed } from '@/entities/reading/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { percent } from '../model/labels.ts';
import type { useSpeech } from '../model/useSpeech.ts';
import './player.css';

export function Player({
  speech,
  speed,
  onSpeed,
}: {
  speech: ReturnType<typeof useSpeech>;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { index, last, playing, problem, goTo, setSeeking } = speech;
  const share = last > 0 ? index / last : 0;
  return (
    <section className="player" aria-label="Read aloud" data-noprint>
      {problem && <p role="alert">{problem}</p>}
      <input
        type="range"
        aria-label="Position in the text"
        aria-valuetext={percent(share)}
        min={0}
        max={Math.max(last, 1)}
        value={index}
        disabled={last < 1}
        style={{ '--share': share } as CSSProperties}
        onChange={(event) => goTo(Number(event.target.value))}
        onPointerDown={() => setSeeking(true)}
        onPointerUp={() => setSeeking(false)}
        onPointerCancel={() => setSeeking(false)}
      />
      <div className="player-row">
        <button
          className="player-button"
          aria-label="Start again"
          title="Start again"
          onClick={() => goTo(0)}
        >
          <Icon name="rotate-cw" />
        </button>
        <div>
          <button
            className="player-button"
            aria-label="Back"
            title="Back"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <Icon name="skip-back" />
          </button>
          <button
            className="player-button player-play"
            aria-label={playing ? 'Pause' : 'Play'}
            title={playing ? 'Pause' : 'Play'}
            onClick={speech.toggle}
          >
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <button
            className="player-button"
            aria-label="Forward"
            title="Forward"
            disabled={index >= last}
            onClick={() => goTo(index + 1)}
          >
            <Icon name="skip-forward" />
          </button>
        </div>
        <label className="player-speed">
          <select
            aria-label="Speed"
            value={speed}
            onChange={(event) => {
              const next = speeds.find((s) => s === Number(event.target.value));
              if (next) onSpeed(next);
            }}
          >
            {speeds.map((value) => (
              <option key={value} value={value}>
                {value}×
              </option>
            ))}
          </select>
          <Icon name="chevron-down" />
        </label>
      </div>
    </section>
  );
}
