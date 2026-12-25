const greeting = (hour: number) => {
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

export function titleFor(
  day: string,
  today: string,
  hour: number,
  name = '',
): string {
  if (day < today) return 'How the day went';
  if (day > today) return 'Plan for the day';
  return [greeting(hour), name].filter(Boolean).join(', ');
}
