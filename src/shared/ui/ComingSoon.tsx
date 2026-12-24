import './comingSoon.css';

// Раздел, до которого ещё не дошёл этап. Говорит об этом прямо, без вымышленных данных.
export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <section className="coming-soon">
      <h1>{title}</h1>
      <div className="card">
        <h2>Этот раздел появится позже</h2>
        <p>{text}</p>
      </div>
    </section>
  );
}
