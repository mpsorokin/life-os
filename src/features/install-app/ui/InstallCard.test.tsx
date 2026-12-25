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
    fireEvent.click(screen.getByRole('button', { name: 'Install' }));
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

it('shows the button only when the browser allows it, and only once', async () => {
  render(<InstallCard />);
  expect(title()).toBeNull();
  const event = offerInstall();
  expect(event.defaultPrevented).toBe(true);
  await pressInstall();
  expect(event.prompt).toHaveBeenCalledOnce();
  expect(title()).toBeNull();
});

it('survives a refusal of the browser', async () => {
  render(<InstallCard />);
  offerInstall(vi.fn(() => Promise.reject(new Error('not allowed'))));
  await pressInstall();
  expect(title()).toBeNull();
});

it('shows steps instead of a button on an iPhone', () => {
  onIphone();
  render(<InstallCard />);
  expect(screen.getByText(/Add to Home Screen/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Install' })).toBeNull();
});

it('does not come back once dismissed', () => {
  render(<InstallCard />);
  offerInstall();
  fireEvent.click(
    screen.getByRole('button', { name: 'Do not offer to install' }),
  );
  offerInstall();
  expect(title()).toBeNull();
  expect(localStorage.getItem('planner:installDismissed')).toBe('true');
});

it('an installed app has no card and asks to keep its data', () => {
  const persist = vi.fn(() => Promise.resolve(true));
  Object.defineProperty(navigator, 'storage', {
    value: { persist },
    configurable: true,
  });
  keepDataWhenInstalled();
  expect(persist).not.toHaveBeenCalled(); // a regular tab

  setInstalled(true);
  onIphone();
  render(<InstallCard />);
  expect(title()).toBeNull();
  keepDataWhenInstalled();
  expect(persist).toHaveBeenCalledOnce();
});
