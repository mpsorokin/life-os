// Run by .githooks/post-commit. Bumps "version" in package.json and package-lock.json from the
// Conventional Commit type of the commit just made, and amends those files into it:
// `!` or a BREAKING CHANGE footer → major, feat → minor, anything else (any type, or a message
// without one) → patch. Every commit bumps.
// No tags or releases. See CLAUDE.md.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILES = ['package.json', 'package-lock.json'];

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8' }).trim();

function tryGit(...args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

type Bump = 'major' | 'minor' | 'patch';

function bumpFor(message: string): Bump {
  const header = /^(\w+)(?:\([^)]*\))?(!)?: /.exec(message);
  if (header?.[2] || /^BREAKING[ -]CHANGE: /m.test(message)) return 'major';
  if (header?.[1] === 'feat') return 'minor';
  return 'patch';
}

function next(version: string, bump: Bump): string {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

const versionAt = (rev: string) => {
  const json = tryGit('show', `${rev}:package.json`);
  return json === null
    ? null
    : (JSON.parse(json) as { version: string }).version;
};

// Rebases, merges and cherry-picks replay commits that already carry their bump.
const busy = [
  'rebase-merge',
  'rebase-apply',
  'MERGE_HEAD',
  'CHERRY_PICK_HEAD',
  'REVERT_HEAD',
];
if (busy.some((name) => existsSync(git('rev-parse', '--git-path', name))))
  process.exit(0);

const bump = bumpFor(git('log', '-1', '--format=%B'));
const parentVersion = versionAt('HEAD~1');
// A root commit, or the commit already changes the version
// (this hook's own amend, or `git commit --amend` of a bumped commit).
if (parentVersion === null || versionAt('HEAD') !== parentVersion)
  process.exit(0);

if (tryGit('diff', '--quiet', '--', ...FILES) === null) {
  console.warn(
    'bump-version: package.json has unstaged changes; version not bumped.',
  );
  process.exit(0);
}

const version = next(parentVersion, bump);
const pkg = readFileSync('package.json', 'utf8');
writeFileSync(
  'package.json',
  pkg.replace(/"version": "[^"]*"/, `"version": "${version}"`),
);

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
  version: string;
  packages?: Record<string, { version?: string }>;
};
lock.version = version;
const root = lock.packages?.[''];
if (root) root.version = version;
writeFileSync('package-lock.json', `${JSON.stringify(lock, null, 2)}\n`);

git('add', '--', ...FILES);
git('commit', '--amend', '--no-edit', '--no-verify');
console.log(`bump-version: ${parentVersion} → ${version} (${bump})`);
