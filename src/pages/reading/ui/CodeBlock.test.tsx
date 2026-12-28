// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { hideToast, Toast } from '@/shared/ui/index.ts';
import { CodeBlock } from './CodeBlock.tsx';

const CODE = 'def one():\n    return 1';
const block = () =>
  render(
    <CodeBlock>
      <code>
        <span>def</span>
        {' one():\n    return 1\n'}
      </code>
    </CodeBlock>,
  );
const press = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'execCommand');
  hideToast();
});

it('copies the text of the block with its indents and says so', async () => {
  const writeText = vi.fn(() => Promise.resolve());
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  block();
  press();
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy();
  expect(writeText).toHaveBeenCalledWith(CODE);
});

it('copies without a clipboard, on a page over plain http', async () => {
  vi.stubGlobal('navigator', {});
  let copied = '';
  document.execCommand = () => {
    copied = (document.activeElement as HTMLTextAreaElement).value;
    return true;
  };
  block();
  press();
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy();
  expect(copied).toBe(CODE);
  expect(document.querySelector('textarea')).toBeNull();
});

it('says that nothing was copied', async () => {
  vi.stubGlobal('navigator', {});
  document.execCommand = () => false;
  block();
  render(<Toast />);
  press();
  expect(await screen.findByText(/did not let/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Copy code' })).toBeTruthy();
});
