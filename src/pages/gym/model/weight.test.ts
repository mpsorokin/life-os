import { expect, it } from 'vitest';
import { formatKg, parseKg } from './weight.ts';

it('reads a comma and a point', () => {
  expect(parseKg('80,2')).toBe(80.2);
  expect(parseKg(' 80.26 ')).toBe(80.3);
  expect(formatKg(80)).toBe('80.0');
});

it('rejects nonsense and an impossible weight', () => {
  for (const text of ['', '80kg', '8', '500', '-80', '80,', '1e2'])
    expect(parseKg(text)).toBeNull();
});
