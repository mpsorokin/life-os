// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import {
  dismissedStore,
  keepDataWhenInstalled,
  listenForInstallOffer,
  offerStore,
} from '../model.ts';
import { InstallCard } from './InstallCard.tsx';

const setInstalled = (matches: boolean) => {
  window.matchMedia = vi.fn(() => ({ matches }) as MediaQueryList);
};
const onIphone = () =>
  vi
    .spyOn(navigator, 'userAgent', 'get')
    .mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
const offerInstall = (prompt = vi.fn(() => Promise.resolve())) => {
  const event = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    { prompt },
  );
  act(() => void window.dispatchEvent(event));
  return event;
};
const pressInstall = () =>
  act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Установить' }));
    await Promise.resolve();
  });
const title = () => screen.queryByRole('heading');

beforeAll(listenForInstallOffer);
beforeEach(() => {
  setInstalled(false);
  offerStore.set(null);
  dismissedStore.set(false);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('показывает кнопку, только когда браузер разрешил установку, и один раз', async () => {
  render(<InstallCard />);
  expect(title()).toBeNull();
  const event = offerInstall();
  expect(event.defaultPrevented).toBe(true);
  await pressInstall();
  expect(event.prompt).toHaveBeenCalledOnce();
  expect(title()).toBeNull();
});

it('не падает, если браузер отказал', async () => {
  render(<InstallCard />);
  offerInstall(vi.fn(() => Promise.reject(new Error('нельзя'))));
  await pressInstall();
  expect(title()).toBeNull();
});

it('на iPhone показывает шаги вместо кнопки', () => {
  onIphone();
  render(<InstallCard />);
  expect(screen.getByText(/На экран/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Установить' })).toBeNull();
});

it('после закрытия больше не появляется', () => {
  render(<InstallCard />);
  offerInstall();
  fireEvent.click(
    screen.getByRole('button', { name: 'Не предлагать установку' }),
  );
  offerInstall();
  expect(title()).toBeNull();
  expect(localStorage.getItem('planner:installDismissed')).toBe('true');
});

it('в установленном приложении карточки нет, а данные просит не стирать', () => {
  const persist = vi.fn(() => Promise.resolve(true));
  Object.defineProperty(navigator, 'storage', {
    value: { persist },
    configurable: true,
  });
  keepDataWhenInstalled();
  expect(persist).not.toHaveBeenCalled(); // обычная вкладка

  setInstalled(true);
  onIphone();
  render(<InstallCard />);
  expect(title()).toBeNull();
  keepDataWhenInstalled();
  expect(persist).toHaveBeenCalledOnce();
});
