import { color } from './color.ts';

interface Props {
  x: number;
  y: number;
  tint: string;
  title: string;
  hint: string; // where it lands if dropped now
}

// The card that follows the pointer while a task is dragged.
export function DragGhost({ x, y, tint, title, hint }: Props) {
  return (
    <div
      className="ghost tinted"
      aria-hidden="true"
      style={{
        ...color(tint),
        transform: `translate(${x + 10}px, ${y - 24}px)`,
      }}
    >
      {title}
      <small>{hint}</small>
    </div>
  );
}
