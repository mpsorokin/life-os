import { expect, it } from 'vitest';
import { pictureOf } from './pictures.ts';

it('finds a picture by the name, whatever its case', () => {
  expect(pictureOf('ingredient', 'some-id', ' Greek  Yogurt')).toContain(
    'greek-yogurt',
  );
  expect(pictureOf('meal', undefined, 'Banana yogurt bowl')).toContain(
    'banana-yogurt-bowl',
  );
});

it('never shows the picture of other food', () => {
  expect(pictureOf('meal', 'x', 'Banana bread')).toBeUndefined();
  expect(pictureOf('ingredient', 'x', 'Bar')).toBeUndefined();
});
