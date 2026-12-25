// The on-screen keyboard covers the bottom of the page and does not resize it.
// Its height goes to --keyboard: dialogs and the toast stay above it, the menu
// stays under it.
const SMALLEST = 120; // less than that is a browser bar

export function watchKeyboard(): void {
  const view = window.visualViewport;
  if (!view) return;
  const apply = () => {
    const covered = window.innerHeight - view.height - view.offsetTop;
    const zoomed = view.scale > 1.01;
    document.documentElement.style.setProperty(
      '--keyboard',
      `${zoomed || covered < SMALLEST ? 0 : Math.round(covered)}px`,
    );
  };
  apply();
  view.addEventListener('resize', apply);
  view.addEventListener('scroll', apply);
}
