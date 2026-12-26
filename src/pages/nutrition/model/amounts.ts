// Amounts of food as they are typed

// “12,5” and “12.5” → 12.5, as exact as it was typed; null if it is not an amount
export function parseAmount(text: string): number | null {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return null;
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

// Of a mass and of servings: there is always some.
export const parsePortion = (text: string) => parseAmount(text) || null;

// A counted mass may be endless, 33.333…: the field shows it shorter and keeps it exact.
export const formatPortion = (value: number) =>
  String(Number(value.toFixed(2)) || value);
