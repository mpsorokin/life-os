// A number that cannot be read is not left out in silence: the focus goes to it.
export function hasWrongField(root: HTMLElement | null): boolean {
  const field = root?.querySelector<HTMLElement>('[data-wrong]');
  field?.focus();
  return Boolean(field);
}
