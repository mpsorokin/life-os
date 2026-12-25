const ROW = 4; // the height of a row of the grid, today.css

// The grid has thin rows and a card takes as many as it is high, so a short card
// leaves no hole below it. In one column the styles do not use it.
export function fitRows(cell: HTMLElement | null) {
  if (!cell) return;
  const fit = () => {
    const grid = cell.parentElement;
    const gap = grid ? Number.parseFloat(getComputedStyle(grid).columnGap) : 0;
    const rows = Math.ceil((cell.offsetHeight + (gap || 0)) / ROW);
    cell.style.setProperty('--rows', String(rows));
  };
  fit();
  // Measured in the next frame: when a row of a card is replaced, WebKit first tells of a
  // height without it, and measuring at once makes it report an error of the page.
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  });
  observer.observe(cell);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
