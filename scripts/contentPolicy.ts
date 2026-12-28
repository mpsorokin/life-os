// GitHub Pages sends no headers of ours, so the policy stands in the page itself. Only in
// the build: the dev server has scripts of its own.
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

const INLINE = /<script>([\s\S]*?)<\/script>/g;

// The browser counts the hash after it has made every line end \n.
const hashOf = (script: string) =>
  `'sha256-${createHash('sha256').update(script.replaceAll('\r\n', '\n')).digest('base64')}'`;

export function contentPolicy(): Plugin {
  return {
    name: 'content-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const scripts = [...html.matchAll(INLINE)].map(([, script = '']) =>
          hashOf(script),
        );
        const policy = [
          "default-src 'self'",
          ['script-src', "'self'", ...scripts].join(' '),
          // The reader takes some of its fonts from Google Fonts.
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          // The photo of the profile is a data: address. A document may show any picture.
          "img-src 'self' data: blob: https: http:",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ');
        return [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: policy,
            },
            injectTo: 'head-prepend',
          },
        ];
      },
    },
  };
}
