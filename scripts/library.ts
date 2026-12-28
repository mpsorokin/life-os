import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { load } from 'js-yaml';
import {
  checkDocument,
  readManifest,
  splitDocument,
} from '../src/entities/reading/model/content.ts';

const root = 'public/library';
const paths = readdirSync(root, { recursive: true, withFileTypes: true })
  .flatMap((entry) => {
    const path = relative(root, join(entry.parentPath, entry.name))
      .split(sep)
      .join('/');
    if (entry.isSymbolicLink())
      throw new Error('No symlinks in library: ' + path);
    return entry.isFile() &&
      /\.md$/i.test(path) &&
      !['README.md', 'AGENTS.md'].includes(path)
      ? [path]
      : [];
  })
  .sort();

const manifest = readManifest(
  paths.map((path) => {
    try {
      const source = new TextDecoder('utf-8', { fatal: true }).decode(
        readFileSync(join(root, path)),
      );
      const { yaml, body } = splitDocument(source);
      const metadata = load(yaml);
      if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata))
        throw new Error('Expected YAML fields');
      const plain = body.replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1');
      const han = plain.match(/\p{Script=Han}/gu)?.length ?? 0;
      const rest =
        plain
          .replace(/\p{Script=Han}/gu, ' ')
          .match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
      const doc: unknown = {
        ...metadata,
        path,
        words: han + rest,
        minutes: Math.ceil(han / 300 + rest / 200),
      };
      checkDocument(doc);
      if (doc.audio && !existsSync(join(root, doc.audio)))
        throw new Error('No such recording: ' + doc.audio);
      return doc;
    } catch (error) {
      throw new Error(path + ': ' + String(error), { cause: error });
    }
  }),
);

writeFileSync(
  join(root, 'manifest.json'),
  JSON.stringify(manifest, null, 2) + '\n',
);
console.log('Indexed ' + manifest.length + ' reading documents.');
