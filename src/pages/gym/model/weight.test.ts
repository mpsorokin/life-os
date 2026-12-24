import { expect, it } from 'vitest';
import { formatKg, parseKg } from './weight.ts';

it('понимает запятую и точку', () => {
  expect(parseKg('80,2')).toBe(80.2);
  expect(parseKg(' 80.26 ')).toBe(80.3);
  expect(formatKg(80)).toBe('80,0');
});

it('не принимает мусор и невозможный вес', () => {
  for (const text of ['', '80кг', '8', '500', '-80', '80,', '1e2'])
    expect(parseKg(text)).toBeNull();
});
