export function titleFor(day: string, today: string, hour: number): string {
  if (day < today) return 'Как прошёл день';
  if (day > today) return 'План на день';
  if (hour < 5) return 'Доброй ночи';
  if (hour < 12) return 'Доброе утро';
  if (hour < 18) return 'Добрый день';
  return 'Добрый вечер';
}
