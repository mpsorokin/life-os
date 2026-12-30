# Planner 2027

A personal planner: the plan for the day, habits, weight, a skill tree, interview preparation, later a full gym tracker. There is one user, but data is always separated by `user_id`. Everything is in English: the interface, quick entry, the example, comments and documents.

Before working, read `docs/VISION.md` (what is taken and what is left out), `docs/PLAN.md` (stages and when they are done) and `docs/DESIGN.md` (the look). Do one stage at a time and stop after it.

## Reading Library

For new reading material, use [the standalone formatting guide and templates](docs/reading-content-guide.md) and follow [public/library/AGENTS.md](public/library/AGENTS.md).

Lessons of the Python AI Engineer course have their own standard, [docs/course-lessons.md](docs/course-lessons.md): theory tied to interviews first, a 10-minute practice. Read it before writing or changing a lesson.

## Stack

- Vite, React with React Compiler, TypeScript (strict), React Router
- vite-plugin-pwa: Workbox builds the service worker (`generateSW`), push is to be added later through `importScripts`
- oxlint, oxfmt, steiger (FSD layers), vitest, Playwright. Do not use Prettier or ESLint
- The tree is drawn by our own code (`src/pages/tree/model/layoutTree.ts`). React Flow 12 (`@xyflow/react`) will be needed if skills are to be dragged
- Publishing: GitHub Pages from `main` (`.github/workflows/ci.yml`)

**No Supabase yet.** Data is stored on the device; read and write it only through `src/shared/lib/storage.ts`, and the plan and what grows without limit (the history of changes, copies made by a restore) through `src/shared/lib/database.ts` (IndexedDB). The plan has one owner, `src/entities/planner/model/data/planStore.ts`: it writes the plan, the queue of changed rows and the history of changes in one transaction. A new stored value has to go into the backup, `src/app/backup/backup.ts`, which also says whether it belongs to the user or to the device. A new part of the plan has to go into `PARTS` of `rows.ts`, the types ask for it: without it changes of the part are lost when two tabs meet. Supabase (Postgres, Auth, RLS, Cron, Edge Functions) and TanStack Query are added as a separate step, see `docs/PLAN.md`. Until the first change the app shows an example (`src/entities/planner/model/data/example.ts`), and it is always labelled as made up. If the shape of the data changes, older stored data has to be converted in `src/entities/planner/model/data/migrate.ts`. The rules below about the database and keys take effect then.

Do not add without agreement: Next.js, a separate server, a UI kit, Redux.

## Rules

- The database schema changes only through new files in `supabase/migrations`. Do not edit applied migrations.
- RLS is on for every table. A new table without policies is a mistake.
- The date of a habit or a weight is the user's local date, `YYYY-MM-DD`. Do not get it through `toISOString()`: in the evening and at night the day would shift.
- Marks are written with `upsert` by primary key, so that a retry from the offline queue duplicates nothing. `id`s are created on the client (`crypto.randomUUID()`).
- The Supabase secret key and the VAPID private key live only in Edge Functions secrets. Do not ask for them in chat, do not write them to files, do not read `.env.local`.
- Before `supabase db push` and before deleting any data, show what will change and wait for consent.
- Accessibility: keyboard control, visible focus, touch targets from 44px, `prefers-reduced-motion`.

## Checks before handing in a stage

`npm run check`, `npm run build`, `npm run e2e`, then open the screen at widths 390 and 1440 and compare it with `docs/DESIGN.md`.

## Commits

Conventional Commits: `feat(today): add week strip`. The `post-commit` hook bumps the version in `package.json`: `feat` the minor one, `!` or `BREAKING CHANGE` the major one, anything else the patch. Do not change the version by hand. Commit and push only when the user asks: a push to `main` publishes the site at once.

## Reference

- The first prototype has been removed from the project, its code is in the git history (`git show d9a40dc:reference/prototype/App.jsx`).
