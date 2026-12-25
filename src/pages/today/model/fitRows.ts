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
  const observer = new ResizeObserver(fit);
  observer.observe(cell);
  return () => observer.disconnect();
}
