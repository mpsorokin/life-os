// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { readAll, replaceAll, storedValue, unsavedStore } from './storage.ts';

const parse = (raw: unknown) => (typeof raw === 'number' ? raw : 0);

describe('storedValue', () => {
  it('keeps a value for the next start', () => {
    storedValue('n', parse).set(5);
    expect(storedValue('n', parse).get()).toBe(5);
  });

  it('survives broken data', () => {
    localStorage.setItem('planner:n', '{oops');
    expect(storedValue('n', parse).get()).toBe(0);
    localStorage.setItem('planner:m', '"text"');
    expect(storedValue('m', parse).get()).toBe(0);
  });

  it('picks up a change from another tab', () => {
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

  it('keeps the value in memory if it cannot be written', () => {
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    const n = storedValue('n', parse);
    expect(n.set(3)).toBe(false);
    expect(n.get()).toBe(3);
    expect(unsavedStore.get()).toEqual(['n']);
    expect(readAll()).toEqual({ n: '3' });
    setItem.mockRestore();
    // The next write that fits takes the others along.
    expect(storedValue('m', parse).set(4)).toBe(true);
    expect(unsavedStore.get()).toEqual([]);
    expect(localStorage.getItem('planner:n')).toBe('3');
  });

  it('tells damaged data from an empty place', () => {
    const strict = (raw: unknown) => {
      if (raw !== null && typeof raw !== 'number') throw new Error('No');
      return raw;
    };
    const problemOf = (text: string) => {
      localStorage.setItem('planner:n', text);
      return storedValue('n', strict).problem();
    };
    expect(storedValue('n', strict).problem()).toBeNull();
    expect(problemOf('{oops')).toBe('broken');
    expect(problemOf('"text"')).toBe('unknown');
    expect(problemOf('5')).toBeNull();
  });
});

describe('replaceAll', () => {
  it('leaves exactly the new values and tells everyone', () => {
    const n = storedValue('n', parse);
    n.set(1);
    localStorage.setItem('planner:old', '1');
    localStorage.setItem('other', 'not ours');
    const listener = vi.fn();
    n.subscribe(listener);
    replaceAll({ n: '2' });
    expect(readAll()).toEqual({ n: '2' });
    expect(n.get()).toBe(2);
    expect(listener).toHaveBeenCalledOnce();
    expect(localStorage.getItem('other')).toBe('not ours');
  });

  it('puts everything back if the new values do not fit', () => {
    replaceAll({ a: '1', b: '2' });
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementationOnce(() => {
        throw new Error('quota');
      });
    expect(() => replaceAll({ a: '3', c: 'big' })).toThrow('quota');
    setItem.mockRestore();
    expect(readAll()).toEqual({ a: '1', b: '2' });
  });
});
