import type { Element, ElementContent, Root } from 'hast';
import { createLowlight } from 'lowlight';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import ini from 'highlight.js/lib/languages/ini';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import powershell from 'highlight.js/lib/languages/powershell';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

// Named one by one, so that the other languages stay out of the bundle. Aliases come
// with them: py, ts, tsx, js, sh, toml, html, yml.
const lowlight = createLowlight({
  bash,
  css,
  diff,
  ini,
  javascript,
  json,
  markdown,
  powershell,
  python,
  sql,
  typescript,
  xml,
  yaml,
});

function languageOf(code: Element) {
  const names = code.properties.className;
  if (!Array.isArray(names)) return undefined;
  return names
    .map(String)
    .find((name) => name.startsWith('language-'))
    ?.slice('language-'.length)
    .toLowerCase();
}

// Colours only the blocks that name their language: a guess is often wrong, and
// a block of plain text should stay plain.
function colour(node: Root | ElementContent) {
  if (node.type !== 'root' && node.type !== 'element') return;
  for (const child of node.children) {
    if (
      node.type === 'element' &&
      node.tagName === 'pre' &&
      child.type === 'element' &&
      child.tagName === 'code'
    ) {
      const language = languageOf(child);
      const [text] = child.children;
      if (language && lowlight.registered(language) && text?.type === 'text')
        child.children = lowlight.highlight(language, text.value)
          .children as ElementContent[];
    } else if (child.type === 'element') colour(child);
  }
}

export const highlightCode = () => colour;
