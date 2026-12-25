import { expect, it } from 'vitest';
import { toCsv } from './csv.ts';

it('escapes texts and leaves numbers alone', () => {
  expect(
    toCsv([
      ['a, b', 'say "hi"', 'two\nlines', null, -5],
      ['=1+1', ' +7', '-', '@x', 'a=b'],
    ]),
  ).toBe(
    `\uFEFF"a, b","say ""hi""","two\nlines",,-5\r\n'=1+1,' +7,'-,'@x,a=b\r\n`,
  );
});
