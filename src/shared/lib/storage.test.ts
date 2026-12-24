// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { storedValue } from './storage.ts';

const parse = (raw: unknown) => (typeof raw === 'number' ? raw : 0);

describe('storedValue', () => {
  it('сохраняет значение для следующего запуска', () => {
    storedValue('n', parse).set(5);
    expect(storedValue('n', parse).get()).toBe(5);
  });

  it('не ломается на испорченных данных', () => {
    localStorage.setItem('planner:n', '{oops');
    expect(storedValue('n', parse).get()).toBe(0);
    localStorage.setItem('planner:m', '"text"');
    expect(storedValue('m', parse).get()).toBe(0);
  });

  it('подхватывает правку из другой вкладки', () => {
    const n = storedValue('n', parse);
    const listener = vi.fn();
    const stop = n.subscribe(listener);
    expect(n.get()).toBe(0);
    localStorage.setItem('planner:n', '7');
    window.dispatchEvent(new StorageEvent('storage', { key: 'planner:n' }));
    expect(listener).toHaveBeenCalledOnce();
    expect(n.get()).toBe(7);
    stop();
  });

  it('держит значение в памяти, если записать нельзя', () => {
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    const n = storedValue('n', parse);
    n.set(3);
    expect(n.get()).toBe(3);
    setItem.mockRestore();
  });
});
