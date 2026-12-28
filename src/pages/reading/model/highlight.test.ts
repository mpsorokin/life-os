import type { Element, ElementContent, Root } from 'hast';
import { expect, it } from 'vitest';
import { highlightCode } from './highlight.ts';

const block = (text: string, language?: string): Element => ({
  type: 'element',
  tagName: 'pre',
  properties: {},
  children: [
    {
      type: 'element',
      tagName: 'code',
      properties: language ? { className: ['language-' + language] } : {},
      children: [{ type: 'text', value: text }],
    },
  ],
});
const textOf = (node: Root | ElementContent): string =>
  node.type === 'text'
    ? node.value
    : 'children' in node
      ? node.children.map((child) => textOf(child as ElementContent)).join('')
      : '';
const classesOf = (node: Root | ElementContent): string[] =>
  node.type === 'root' || node.type === 'element'
    ? [
        ...(node.type === 'element' && node.tagName === 'span'
          ? [String(node.properties.className)]
          : []),
        ...node.children.flatMap((child) => classesOf(child as ElementContent)),
      ]
    : [];
function highlighted(...children: Element[]): Root {
  const tree: Root = { type: 'root', children };
  highlightCode()(tree);
  return tree;
}

it('marks the words of a language and keeps the text as it was', () => {
  const code = '@cache\ndef total(n: int) -> str:\n    return f"{n}"  # sum\n';
  const tree = highlighted(block(code, 'python'));
  expect(textOf(tree)).toBe(code);
  expect(classesOf(tree)).toEqual(
    expect.arrayContaining(['hljs-meta', 'hljs-keyword', 'hljs-comment']),
  );
});

it('knows the short names, also inside a list', () => {
  const item: Element = {
    type: 'element',
    tagName: 'li',
    properties: {},
    children: [block('const a = 1;', 'ts')],
  };
  expect(classesOf(highlighted(item))).toContain('hljs-keyword');
  expect(classesOf(highlighted(block('[tool]\na = 1', 'toml')))).not.toEqual(
    [],
  );
});

it('leaves a block without a known language plain', () => {
  const tree = highlighted(
    block('def a(): pass'),
    block('def a(): pass', 'text'),
    block('def a(): pass', 'cobol'),
  );
  expect(classesOf(tree)).toEqual([]);
});
