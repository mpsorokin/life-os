// plural(3, 'дело', 'дела', 'дел') → 'дела'
export function plural(n: number, one: string, few: string, many: string) {
  const tens = n % 100;
  const units = n % 10;
  if (tens >= 11 && tens <= 14) return many;
  if (units === 1) return one;
  return units >= 2 && units <= 4 ? few : many;
}
