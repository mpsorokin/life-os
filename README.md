# life-os

Planner 2027: a personal planner for the day, the week and the year. The interface is in Russian. Tasks, habits, weight, workouts, skills and goals can be added, changed and removed. There are no reminders or sync yet, see `docs/PLAN.md`.

On first launch the app shows a made-up example. "Начать с чистого" removes its tasks, marks, weight, workouts and goals, and keeps the habits and the skill trees as a starting point.

Data is stored only on the device, in this browser. Clearing the browser data deletes it.

## Sections

- **Сегодня** (Today): the day at a glance, a day ribbon with draggable tasks, habits and a focus timer.
- **План** (Plan): the week by days, the week by hours, and the month.
- **Работа** (Work): a kanban board, projects, time tracking and invoices.
- **Привычки** (Habits), **Зал** (Gym and weight), **Дерево** (Skill trees).
- **Год** (Year): every day by share done, and goals split into steps.

## Dragging tasks

- **Mouse:** drag a task to another hour or day. Drag its edge to change the length. Esc cancels.
- **Touch:** hold a task for a moment, then drag. A quick swipe still scrolls.
- **Keyboard** (day ribbon and week by hours): arrows move the focused task, Shift with arrows changes its length.

Overlapping tasks are highlighted while you drag, and every move can be undone from the message at the bottom.

## Work

- **Board:** three columns, «Сделать», «В работе» and «Готово». Drag cards or move them with the arrows. It shows the same tasks as the plan and can be narrowed to one project.
- **Projects:** a client, a colour and an hourly rate, all optional but the name.
- **Time:** start a timer from a card, a project or the Time tab. One timer runs at a time and stays visible on every page. Entries can also be added by hand. The week and the month are summed up by project.
- **Invoices:** made from the tracked time of a project that is not billed yet, or from scratch. Time goes into an invoice only once; deleting the invoice frees it. There is no tax calculation.

## Printing and PDF

The plan, the time report and invoices have a print button. Choose "Save as PDF" in the browser's dialog. Printing always uses the light theme.

## Colours

There are four colours and a dark theme, both switched in the header. Violet changes the whole palette: lavender in the light theme, plum in the dark one.

## Installing on a phone or computer

A card at the bottom of Today offers to install the planner as an app. Chrome and Edge get a button, iPhone and iPad get steps for Safari. After the first visit the planner works offline and updates itself.

On iPhone the installed app has its own storage: entries made in Safari do not move into it.

## Running

```bash
npm install
npm run dev
```

| Command         | What it does                               |
| --------------- | ------------------------------------------ |
| `npm run check` | lint, FSD layers, formatting, types, tests |
| `npm run e2e`   | browser tests: desktop, Android, iPhone    |
| `npm run build` | build into `dist/`                         |

`npm run e2e` needs the browsers once: `npx playwright install chromium webkit`.

Images for the install dialog and shortcuts live in `public/screenshots` and `public/shortcuts`. If the screens change noticeably, run `npm run build && npm run pwa-images`.

## Publishing

A push to `main` runs the checks and publishes the site to GitHub Pages (`.github/workflows/ci.yml`). Tests do not run there, so run them locally. One-time repository setup: Settings, Pages, Source: GitHub Actions.

## Layout

- `src/app`: startup, routes, menu, colours, shared styles
- `src/pages`: one folder per section
- `src/features`: task and habit dialogs, the focus timer, time tracking, the install card
- `src/entities/planner`: planner data, rules and the example
- `src/shared`: dates, dragging, on-device storage, icons
- `docs`: vision, plan, design, prototype screenshots (in Russian)
- `reference`: the prototype, a model for looks and behaviour; not part of the build
- `supabase`: a migration for later, not applied yet
