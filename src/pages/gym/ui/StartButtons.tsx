interface Props {
  onStart: () => void;
  onLog: () => void;
}

// The two ways to begin: with a clock from this moment, or by hand afterwards
export default function StartButtons({ onStart, onLog }: Props) {
  return (
    <div className="form-actions">
      <button type="button" className="btn" onClick={onStart}>
        Start now
      </button>
      <button type="button" className="btn soft" onClick={onLog}>
        Log past workout
      </button>
    </div>
  );
}
