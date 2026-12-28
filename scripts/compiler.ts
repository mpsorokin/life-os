// React Compiler leaves a component it cannot compile as it is and says nothing, and the
// app has no manual memo to fall back on. This fails when there is such a component.
import { globSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from 'node:worker_threads';

interface CompilerEvent {
  kind: string;
  fnLoc?: { start: { line: number } } | null;
  detail?: { reason?: string; options?: { reason?: string } };
  reason?: string;
}
interface Result {
  compiled: number;
  skipped: string[];
}

async function compile(files: string[]): Promise<Result> {
  const { transformSync } = await import('@babel/core');
  const { default: compiler } = await import('babel-plugin-react-compiler');
  let compiled = 0;
  const skipped: string[] = [];
  for (const file of files) {
    const logEvent = (_: string | null, event: CompilerEvent) => {
      if (event.kind === 'CompileSuccess') {
        compiled += 1;
        return;
      }
      const { detail } = event;
      const reason = detail?.reason ?? detail?.options?.reason ?? event.reason;
      const line = event.fnLoc?.start.line ?? 1;
      skipped.push(`${file}:${line} ${reason ?? event.kind}`);
    };
    transformSync(readFileSync(file, 'utf8'), {
      filename: file,
      configFile: false,
      babelrc: false,
      code: false,
      parserOpts: {
        plugins: file.endsWith('x') ? ['typescript', 'jsx'] : ['typescript'],
      },
      plugins: [[compiler, { logger: { logEvent } }]],
    });
  }
  return { compiled, skipped };
}

const inThread = (files: string[]) =>
  new Promise<Result>((resolve, reject) => {
    new Worker(new URL(import.meta.url), { workerData: files })
      .once('message', resolve)
      .once('error', reject);
  });

if (isMainThread) {
  // Without JSX there is only a hook to compile.
  const files = globSync('src/**/*.{ts,tsx}').filter(
    (file) =>
      !/\.test\.tsx?$/.test(file) &&
      (file.endsWith('x') || /\buse[A-Z]/.test(readFileSync(file, 'utf8'))),
  );
  const threads = Math.min(4, availableParallelism());
  const results = await Promise.all(
    Array.from({ length: threads }, (_, thread) =>
      inThread(files.filter((_file, i) => i % threads === thread)),
    ),
  );
  const skipped = results.flatMap((result) => result.skipped).sort();
  const compiled = results.reduce((sum, result) => sum + result.compiled, 0);
  if (skipped.length > 0 || compiled === 0) {
    const title = 'React Compiler skipped these components and hooks:';
    console.error([title, ...skipped].join('\n  '));
    process.exitCode = 1;
  } else console.log(`React Compiler: ${compiled} components and hooks`);
} else parentPort?.postMessage(await compile(workerData as string[]));
