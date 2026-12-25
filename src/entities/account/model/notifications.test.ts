import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FORMATS,
  formatsStore,
  momentAt,
  toMinutes,
} from '@/shared/lib/index.ts';
import {
  DEFAULT_NOTIFICATIONS,
  notificationsError,
  notificationStore,
  quietEnd,
} from './notifications.ts';

const at = (day: string, time: string) => momentAt(day, toMinutes(time));
const quiet = { quiet: true, quietFrom: '23:00', quietTo: '08:00' };

afterEach(() => void formatsStore.set(DEFAULT_FORMATS));

describe('quiet hours', () => {
  it('hold on both sides of midnight', () => {
    const end = at('2026-12-25', '08:00');
    expect(quietEnd(quiet, at('2026-12-24', '22:59'))).toBeNull();
    expect(quietEnd(quiet, at('2026-12-24', '23:00'))).toBe(end);
    expect(quietEnd(quiet, at('2026-12-25', '00:00'))).toBe(end);
    expect(quietEnd(quiet, at('2026-12-25', '07:59'))).toBe(end);
    expect(quietEnd(quiet, at('2026-12-25', '08:00'))).toBeNull();
  });
  it('may lie inside one day, or be off', () => {
    const noon = { quiet: true, quietFrom: '12:00', quietTo: '14:00' };
    expect(quietEnd(noon, at('2026-12-24', '13:00'))).toBe(
      at('2026-12-24', '14:00'),
    );
    expect(quietEnd(noon, at('2026-12-24', '23:30'))).toBeNull();
    expect(
      quietEnd({ ...quiet, quiet: false }, at('2026-12-24', '23:30')),
    ).toBeNull();
  });
  it('go by the time zone of the settings', () => {
    formatsStore.set({ ...DEFAULT_FORMATS, zone: 'Asia/Tokyo' });
    // 23:30 in Tokyo
    expect(quietEnd(quiet, Date.parse('2026-12-24T14:30:00Z'))).toBe(
      Date.parse('2026-12-24T23:00:00Z'),
    );
  });
});

it('reads old and damaged settings', () => {
  expect(notificationStore.parse(undefined)).toEqual(DEFAULT_NOTIFICATIONS);
  expect(
    notificationStore.parse({ on: true, before: 7, quietFrom: '25:00' }),
  ).toEqual({ ...DEFAULT_NOTIFICATIONS, on: true });
});

it('needs whole times', () => {
  const settings = DEFAULT_NOTIFICATIONS;
  expect(notificationsError(settings)).toBeNull();
  expect(notificationsError({ ...settings, dueAt: '' })).toContain('Deadlines');
  expect(notificationsError({ ...settings, quietTo: '23:00' })).toContain(
    'differ',
  );
  expect(
    notificationsError({ ...settings, quiet: false, quietTo: '' }),
  ).toBeNull();
});
