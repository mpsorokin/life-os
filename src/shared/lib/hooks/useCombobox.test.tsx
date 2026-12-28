// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useCombobox } from './useCombobox.ts';

const NAMES = ['One', 'Two', 'Three'];
const onEnter = vi.fn<(active: number) => void>();
function List({ count = 3, isFirstChosen = false }) {
  const { listId, fieldProps, optionProps } = useCombobox({
    ...{ count, isFirstChosen, onEnter },
  });
  return (
    <>
      <input {...fieldProps} aria-label="Find" />
      <div id={listId} role="listbox">
        {NAMES.slice(0, count).map((name, i) => (
          <div {...optionProps(i)} key={name}>
            {name}
          </div>
        ))}
      </div>
    </>
  );
}
const press = (key: string, extra = {}) =>
  fireEvent.keyDown(screen.getByRole('combobox'), { key, ...extra });
const chosen = () =>
  screen.queryByRole('option', { selected: true })?.textContent;

it('goes round the list from either end and names the chosen one', () => {
  render(<List />);
  expect(chosen()).toBeUndefined();
  press('ArrowUp');
  expect(chosen()).toBe('Three');
  press('ArrowDown');
  expect(chosen()).toBe('One');
  expect(
    screen.getByRole('combobox').getAttribute('aria-activedescendant'),
  ).toBe(screen.getByText('One').id);
  press('Enter');
  expect(onEnter).toHaveBeenLastCalledWith(0);
});

it('keeps to a list that became shorter and does not take a word being typed', () => {
  const { rerender } = render(<List isFirstChosen />);
  expect(chosen()).toBe('One');
  press('ArrowUp');
  rerender(<List isFirstChosen count={2} />);
  expect(chosen()).toBe('Two');
  rerender(<List isFirstChosen count={0} />);
  onEnter.mockClear();
  press('Enter', { isComposing: true });
  expect(onEnter).not.toHaveBeenCalled();
  press('Enter');
  expect(onEnter).toHaveBeenCalledWith(-1);
});
