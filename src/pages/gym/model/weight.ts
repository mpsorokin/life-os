import { weightAverage, type Planner } from '@/entities/planner/index.ts';
import { addDays } from '@/shared/lib/index.ts';

export const formatKg = (kg: number) => kg.toFixed(1).replace('.', ',');

// «80,25» → 80.3; null, если это не вес
export function parseKg(text: string): number | null {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return null;
  const kg = Math.round(Number(text.replace(',', '.')) * 10) / 10;
  return kg >= 20 && kg <= 400 ? kg : null;
}

const DAYS = 42;
const MARGIN = 0.4;

export interface WeightPoint {
  day: string;
  x: number; // доли от 0 до 1
  value: number | undefined;
  valueY: number;
  averageY: number | null;
}

// График за 6 недель: отдельные дни и среднее за 7 дней
export function weightChart(planner: Planner, today: string) {
  const days = Array.from({ length: DAYS }, (_, i) =>
    addDays(today, i - DAYS + 1),
  );
  const values = days
    .map((day) => planner.weights[day])
    .filter((kg) => kg !== undefined);
  if (values.length < 2) return null;

  const averages = days.map((day) => weightAverage(planner, day));
  const all = [...values, ...averages.filter((kg) => kg !== null)];
  const low = Math.min(...all) - MARGIN;
  const high = Math.max(...all) + MARGIN;
  const y = (kg: number) => (kg - low) / (high - low);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return {
    min: { value: min, y: y(min) },
    max: { value: max, y: y(max) },
    points: days.map((day, i): WeightPoint => {
      const value = planner.weights[day];
      const average = averages[i] ?? null;
      return {
        day,
        x: i / (DAYS - 1),
        value,
        valueY: value === undefined ? 0 : y(value),
        averageY: average === null ? null : y(average),
      };
    }),
  };
}
