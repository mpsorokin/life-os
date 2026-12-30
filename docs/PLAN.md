# Plan

**Where we are now.** At the user's request the screens of stages 1, 2, 4 and 5 were built at once, and data is stored on the device. Later came the month, the week by hours, dragging by time, the focus timer and goals for the year, then the Work section (board, projects, time, invoices) and printing to PDF, then tasks for a week, deadlines, repeats, custom project columns and time by hour. Then the screens were grouped into five sections (Today, Planner, Work, Goals, Lifestyle) with search over all of them, and an account menu with the profile and the settings was added. After that came a backup with a checked restore, CSV tables and a history of changes, which the reports need. Then Today became adjustable: the order, the size and more cards, apart for a computer and a phone. Then the inbox got its own order, filters and moves, and the top three of the week, countdowns to several events and a note for each day were added. Then goals got pages of their own, seven ways of counting progress, links to skills and projects, milestones and a list of completed ones. Then came the weekly review: the results of a week next to the one before, sorting out what is left and planning the next week, with the milestones and steps of goals. Then the plan moved into IndexedDB, together with a queue of changed rows for the future sync. Then came events, blocks and reminders apart from tasks, free time with the tasks that fit it, how full a day is, and a day that may end after midnight. Then came templates of days and weeks, and Start my day, which plans a day from the moment it starts as a draft. Then came Insights: reports over any period, planned next to actual time with the plan read back from the history of changes, and the entries behind every number. A focus session now knows its task and its hours, a workout its length. Then came moving a task to a free window with the exact time of every choice, for a whole series too, and reminders with their settings, which work while the planner is open. Then Gym became a section of its own, with a journal that can be searched, unfinished workouts to resume and corrections that do not finish a workout again. Then sets got weights, a mark of their own and a volume. Then exercises got a catalogue with ids: a search inside the workout, a page with the last results of each, other names, and an archive. Then came the import of the old gym tracker: its files are checked, compared with the plan and added at once, and an import can be taken back. Then a workout got a clock with pauses, a rest between the sets and supersets, while a past one is still written down by hand. Then came templates of workouts: a finished one is saved with every set as a target, put in order and started again with empty sets, or repeated without a template. Then workouts got into the plan: a task of the gym can be a workout with a template, it is moved like any other task and started from Today or Gym, and finishing closes that task alone. Then came the progress of exercises: the best results, records and a chart on the page of each, and in Insights the workouts of a period with their days, volume and muscle groups next to the period before, all counted by the same functions (`growth/performed.ts`). Then the weight got a chart for up to a year, a list of measurements to correct, the goal that goes by it and a field on Today (`growth/bodyWeight.ts`). Then came Nutrition: the user's own products and a journal of food by days, whose entries keep the label of their moment (`growth/food.ts`). Then came meals: recipes whose portions keep what was in them (`growth/meals.ts`), targets of a day with the date they start on (`growth/foodTargets.ts`), the week of the journal and a card for Today. Then habits became flexible: set days or any number of days a week, rules with the date they start on, a pause and an archive, days planned by hand, and marks that come from finished workouts, weight and food (`growth/habits.ts`). Then came what was worth taking from the old gym tracker: an import of products and meals (`imports/food.ts`), one search for both, the time of an entry, targets worked out from the body and what is left for today (`growth/foodNeeds.ts`), more exercises, ready programs (`growth/readyPrograms.ts`) and a little more weight when every target was reached. Its levels, achievements and 1RM were left out. Then Nutrition got a new look with pictures, and products and meals that are always there (`growth/baseFood.ts`): the plan keeps only what the user changes in them. Then came a Python course (`growth/course.ts`): a goal and a roadmap that every plan gets, and texts in `public/library/engineering/python`. The settings hide them from the pages (`usePlanner`), never from the stored plan (`useWholePlanner`). Its lessons are written module by module, and answers are not checked by AI. Then the course got a page of its own (`src/pages/course`, `growth/courseProgress.ts`): theory and practice apart, repeats, an interview with marks by the user, the way to the advanced level, planning by days, and an area of its own, Python (plan format 7). Events do not repeat yet, and nothing reaches a closed planner: that comes with stage 3. Still to do: Supabase and reminders to a closed app (stage 3).

## 1. Foundation

- Vite + React + TypeScript, routes: Today, Week, Habits, Gym, Tree, Year.
- Checks, the version hook and publishing to GitHub Pages as in `easy-chinese`.
- Manifest, icons, service worker, installing on a phone.
- The Today screen: a header with the date and the week, no made-up data.
- Choice of colour, stored on the device.

Done when: the app installs on Android and iPhone, works in a desktop browser and opens offline.

## Postponed: Supabase

No later than stage 3: without a server, reminders cannot reach a closed app.

- Sign-in through Supabase Auth. On iPhone a link from an email opens in Safari, not in the installed app, so a code from the email or another way is needed.
- The migrations from `supabase/migrations` (run only on a local Postgres, not on Supabase yet). Which rows a change has touched is already in the `queue` store, one entry for a row (`planStore.ts`, `rows.ts`). It names the row alone: what to write is in the plan, and a row that is not there has to be deleted. An entry `['order', list]` says that the order of a list has changed; the order of tasks, habits and projects needs a position column. Nothing reads the queue yet. An entry made by 1.6.0 or earlier may still have a `value` or `gone`, to be passed over. An entry has no version of the server row: it comes with the sync, and so does the difference between adding to a mark and setting it. Database types generated by the Supabase CLI.
- TanStack Query, moving data from the device to the database. The first sync compares everything: the queue starts anew after a restore.
- Every account gets a local database of its own, so signing out hides its data. The plan without an account stays in `life-os`. Which settings follow the user is listed in `src/app/backup/backup.ts` (`FOR_ALL_DEVICES`).
- **Test push early:** the "Send a test notification" button in the settings shows one from the page so far. It has to go through the server.

Done when: sign-in works, data from the device is not lost, and a test notification arrives while the app is closed.

## 2. Habits and weight

- Habits: create, edit, pause, archive, choose weekdays or any number of days a week. The kind is a "check" (`target = 1`) or a "number" (`target > 1`, `unit`). `Habit.rules` holds the schedule, the target and the source with the date each starts on. A goal of the week starts on a Monday, so a week never has two. What a journal says about a day is always worked out and never written into `marks`.
- One-tap marking on Today, works offline.
- Weight: one value a day, the 7-day average in large type, a chart below it.
- Year: the darker the day, the larger the share of habits done out of those planned for that day.

Until Supabase is connected, everything is stored on the device.

Done when: a mark survives a restart and past days can be corrected. After Supabase is connected: a mark made offline reaches the database exactly once.

## 3. Reminders

**Done on the device:** the settings (`notifications`), the time of a habit (`Habit.remind`, on the days of the habit or until the goal of the week), and reminders while the planner is open. `src/app/reminders/alerts.ts` works out from the plan what is due, and nothing of it is stored but the ids of what was delivered. A press on a notification is handled by `public/notifications-sw.js`, where push goes too. Left for the server:

- `Habit.remind` goes into the `reminders` table, the time zone comes from the device. The tables of habits in `supabase/migrations` know neither rules with dates, pauses, planned days nor sources yet: that needs a new migration.
- Cron calls an Edge Function once a minute. It takes reminders through `claim_due_reminders()` and sends push messages.
- Tasks, events, deadlines and the review need tables of their own: `reminders` knows only habits. Quiet hours and what is too late are checked before sending, by the same rules as in `alerts.ts`.
- One delivery is a rule, a moment and a subscription, so a second run sends nothing twice. An open page and a push must not both remind.
- Delete a subscription that answers 404 or 410.
- Do not remind about a habit that is already done today (the database function already handles this).
- Keep the project URL and the key for calls from Cron in Supabase Vault.
- On iPhone, push works only from iOS 16.4 and after adding the app to the Home Screen: show a hint.

## 4. Tasks and the tree

- Quick entry with date and time parsing: `parseQuick`, covered by tests.
- The week with dragging, the inbox, one main task a day.
- Tables for tasks, skills, steps and links. A step has its own `id` and `done_at`.
- A task may refer to a step: closing the task closes the step.
- The skill tree, colours from `docs/DESIGN.md`.
- On Today: the task list, the day line, the "Next steps" block, a note that counts the days to the nearest event.

## 5. Gym

- Start by going through the user's old tracker: ask where its code and data are. Do not invent the schema in advance.
- Sets, weights, reps, the previous result next to the goal.
- A finished workout counts by itself for the habits whose source is the gym (never by their name), closes the matching skill step and the task it was planned as, and no other task.

## Not now

The list is in `VISION.md`, section "Leaving out". Also: experience points and levels, shared access.
