// Time of day: HH:MM as text, or minutes from midnight.
export const pad2 = (n: number) => String(n).padStart(2, '0');

export function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

export const toTime = (minutes: number) =>
  `${pad2(Math.floor(minutes / 60) % 24)}:${pad2(minutes % 60)}`;

export function minuteOf(moment: Date | number): number {
  const d = new Date(moment);
  return d.getHours() * 60 + d.getMinutes();
}

export const clockOf = (moment: Date | number) => toTime(minuteOf(moment));
