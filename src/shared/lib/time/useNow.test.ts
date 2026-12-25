// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useNow, useToday } from './useNow.ts';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 24, 23, 59, 45));
});
afterEach(() => vi.useRealTimers());

it('moves everything to the new day at once', () => {
  const now = renderHook(() => useNow());
  const today = renderHook(() => useToday());
  expect(today.result.current).toBe('2026-12-24');
  act(() => {
    vi.advanceTimersByTime(30_000);
  });
  expect(today.result.current).toBe('2026-12-25');
  expect(now.result.current.getDate()).toBe(25);
});

it('draws what needs only the day once a day', () => {
  vi.setSystemTime(new Date(2026, 11, 24, 12, 0));
  let drawn = 0;
  renderHook(() => {
    drawn += 1;
    return useToday();
  });
  const before = drawn;
  act(() => {
    vi.advanceTimersByTime(10 * 60_000);
  });
  expect(drawn).toBe(before);
});

it('stops when nobody looks at it', () => {
  const { unmount } = renderHook(() => useNow());
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
