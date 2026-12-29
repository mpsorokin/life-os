export const TIMER_ID = 'focus-timer'; // the card or the strip, never both

// Brings the timer of the page into sight, with the focus on its first button.
export function showTimer(): void {
  const timer = document.getElementById(TIMER_ID);
  timer?.scrollIntoView({ block: 'center' });
  timer?.querySelector('button')?.focus({ preventScroll: true });
}
