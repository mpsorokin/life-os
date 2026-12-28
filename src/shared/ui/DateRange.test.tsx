// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DateRange } from './DateRange.tsx';
import { Fold } from './Fold.tsx';

it('passes on only a period that makes sense and lets a year be typed', () => {
  const onChange = vi.fn();
  render(
    <DateRange
      range={{ from: '2026-10-01', to: '2026-12-01' }}
      max="2026-12-24"
      onChange={onChange}
    />,
  );
  const from = screen.getByLabelText<HTMLInputElement>('From');
  const type = (field: HTMLElement, value: string) =>
    fireEvent.change(field, { target: { value } });
  type(from, '0002-10-01'); // the first digit of 2025
  expect(from.value).toBe('0002-10-01');
  type(from, '2026-12-02'); // after the end
  type(screen.getByLabelText('To'), '2026-12-25'); // ahead
  expect(onChange).not.toHaveBeenCalled();
  type(from, '2025-10-01');
  expect(onChange).toHaveBeenCalledExactlyOnceWith({
    from: '2025-10-01',
    to: '2026-12-01',
  });
  type(from, '');
  fireEvent.blur(from);
  expect(from.value).toBe('2026-10-01');
});

it('draws what is folded only once it is open', () => {
  const content = vi.fn(() => <p>Rows</p>);
  render(<Fold title="Show">{content}</Fold>);
  expect(content).not.toHaveBeenCalled();
  const fold = screen.getByText('Show').closest('details');
  if (!fold) throw new Error('No details');
  fold.open = true;
  fireEvent(fold, new Event('toggle'));
  expect(screen.getByText('Rows')).toBeTruthy();
  fold.open = false;
  fireEvent(fold, new Event('toggle'));
  expect(screen.queryByText('Rows')).toBeNull();
});
