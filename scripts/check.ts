// Every check at once: they do not depend on each other. All of them run to the end, so
// one run shows everything that is wrong. What passed is one line, what failed is shown whole.
import { spawn } from 'node:child_process';

const CHECKS = [
  'lint',
  'lint:fsd',
  'format:check',
  'typecheck',
  'lint:compiler',
  'test',
];

const run = (name: string) =>
  new Promise<boolean>((resolve) => {
    const start = performance.now();
    const child = spawn(process.execPath, ['--run', name], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        ...(process.stdout.isTTY && { FORCE_COLOR: '1' }),
      },
    });
    const output: Buffer[] = [];
    child.stdout.on('data', (part: Buffer) => output.push(part));
    child.stderr.on('data', (part: Buffer) => output.push(part));
    child.on('error', (error) => output.push(Buffer.from(error.message)));
    child.on('close', (code) => {
      const seconds = ((performance.now() - start) / 1000).toFixed(1);
      const passed = code === 0;
      console.log(`${passed ? 'passed' : 'FAILED'}  ${name}, ${seconds} s`);
      if (!passed) console.log(Buffer.concat(output).toString());
      resolve(passed);
    });
  });

const results = await Promise.all(CHECKS.map(run));
process.exitCode = results.every(Boolean) ? 0 : 1;
