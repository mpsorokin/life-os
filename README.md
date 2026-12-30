# life-os

Planner 2027: a personal planner for the day, the week and the year. Tasks, habits, weight, workouts, skills and goals can be added, changed and removed. Reminders work while the planner is open. There is no sync yet, and nothing reaches a closed app, see `docs/PLAN.md`.

On first launch the app shows a made-up example. "Start fresh" removes its tasks, marks, weight, workouts and goals, and keeps the habits and the roadmaps as a starting point. What you have written yourself stays. If there is something of yours, a dialog first says what stays and what goes; weekly reviews go, because the made-up tasks were counted in them.

Data is stored only on the device, in this browser. Clearing the browser data deletes it, so export a backup from time to time.

## Sections

- **Today**: the day at a glance, a day ribbon with draggable tasks, habits and a focus timer. The cards can be arranged, see below. Free windows of the day and how full it is are shown too.
- **Planner**: the week by days, the week by hours, the month and the year, where every day is coloured by the share done. The selected day stays when you change the scale or switch between Planner and Work. Above the days stand the three results of the week. A phone shows one day at a time under a line with the dates, and Show the whole week opens the rest. The inbox holds tasks without a day or a week.
  - **Work** opens the kanban board, projects, time tracking and invoices from Planner.
- **Goals**: goals with their progress and next step, roadmaps (skills that open one after another), milestones and completed goals. A Python course comes with the app: a goal, a roadmap of 60 lessons on two levels with an interview between them, and its texts in Reading.
- **Lifestyle** tracks habits, body weight and food, see below.
  - **Gym** opens the workout journal, exercises and training templates from Lifestyle.
- **Reading** opens the library and reader. The headphones read a text aloud up to its vocabulary, with a voice of the device or the browser. Some of those voices need a connection. A block of code has a button that copies it.

## Today

The date and the day summary are always on top. The ring shows how much of the day is done: a task counts as one, a habit done in part counts by its share. With two of three tasks done and one habit done by half that is 2.5 of 4, so 63%. Focus minutes stand apart. The gym has a card of its own, for the week of the chosen day.

**Customize Today**, at the bottom of the page and in the account menu, opens the editor:

- Move cards by the handle or with the arrows, hide them, choose a size. A computer and a phone have their own order. On a phone there is one column, so there are no sizes.
- Add more cards: free time, next up, coming up, deadlines, tomorrow, the inbox, the top three, quick notes, weekly progress, goals, focus statistics, weight, food, a calendar, the year and recent activity.
- Choose the look. **Compact** has a lower date and a shorter day summary, so the tasks are seen without scrolling, and on a phone Tasks shows the first three until **Show all**. A computer and a phone have their own look, and your order of the cards stays. A new planner starts with it, an older one keeps its look until you change it.
- Some cards have settings: how many days to look ahead, which goals to show, which events to count the days to.
- Nothing changes until Save, and leaving with changes asks first. Hiding a card or restoring the defaults deletes no entries. A focus session goes on without its card and is shown in a strip on top, with the name of its task.

**Countdown** counts the days to an event: an interview, an exam, a trip. There may be several, the nearest or the pinned one is shown. The milestones of active goals are among the events. An event may be linked to a goal, a project or a roadmap. Then the card shows how much of it is done and how many steps a day are left, rounded up, over the days you prepare on. Repeating tasks of a project are not counted. After the day it asks whether to complete, move or delete the event.

**Quick notes** keep one short note for each date. It is stored while you type. Select a piece of it to make a task: the quick entry opens with that text, and the note stays.

## Search

The magnifier or Ctrl+Shift+F looks through the titles of tasks, projects, goals, milestones, skills and steps, the names of exercises, the text of notes, the titles and tags of the texts in Reading, and the pages inside the sections, such as Nutrition or Invoices. In Reading the texts come first, a text outside the open shelf is marked **In all documents**, and the way back leads to the same shelf and place in the list. **Search the library** takes what you typed to the field of the library, which knows the descriptions too. Arrows choose a result, Enter opens it on its page, a task on its day. Completed ones are folded away. Of a repeating task only the nearest occurrence is listed, of an exercise the last workout with it, or its card in the catalogue if it was never done. An exercise is found by its other names too. A note opens on its day even if its card is hidden.

## Tasks

A task is planned for a day (with or without a time), for a whole week, or waits in the inbox without a date. Any task may also have a deadline: a date and a time to finish by. A deadline is shown on its day, and on Today until the task is done.

- **Repeats:** every few days, weeks (on chosen weekdays), months or years, with an optional last day. An occurrence can be done, moved, changed or removed alone, or together with all later ones.
- **Quick entry** (Ctrl+K): `gym tue 19:00`, `report by fri 18:00`, `clean up this week`, `stand-up every mon 10:00`, `dentist fri 4:30pm`, `mail every weekday`, `water the plants every week`. Before saving, it shows what day, week or list the task is planned for, and the button names it: Add to Wednesday, Add to Inbox. The deadline is on a line of its own. Both can be changed there, one without the other: a press on **Plan for** or **Deadline** opens its fields, and what you set stays while you go on typing. **More details** opens the form with all of it, and Cancel there comes back to the text. For the gym there are two buttons: Add as a task, the same as Enter, and Plan as workout, which opens the form of a planned workout. Esc clears the field.
- **Inbox:** open tasks without a day or a week. Send each to today, this week or Someday, find a free time for it, or choose several and look at the move before making it. The project, the step and the deadline stay. Tasks in Someday are not counted, but their deadlines still remind of themselves.
- **Top three:** up to three results for a week, picked from tasks, the inbox and the steps of goals and roadmaps. A step without a task gets one. The share done is of what was picked: one of two is 50%. If a result moves to another week, it can be pinned there or give up its place.
- **Time:** the play button on a task starts its timer. The task dialog lists when it was worked on. The focus timer can be given a task too, or takes the one whose timer is running. **Focus** next to Done at the main task of today starts a session for it, with the length chosen in the timer. If a session or a break is on, the button leads to the timer and changes nothing in it. It does not start the timer of the task.
- **Workouts** may have a name and a length in minutes, which counts in Insights. A set has reps, a weight if there is one, and a mark that it is done: only marked sets count. The weight is what you enter, in the units of the profile; the weight of the body or of a second dumbbell is not added. Finishing first asks about sets that are filled in without a mark and about empty ones. The volume is reps × weight over the sets with a weight, other reps are counted apart. An unfinished one is resumed from Gym or from its card on Today, and no second one starts beside it. The journal is searched by name, exercise and period. Correcting a finished workout leaves the steps and the tasks it closed as they are. A habit that goes by the gym follows the workouts of the day.
- **Finish** shows what was recorded, the new records and those that were matched, and the steps of skills it has closed.
- **Templates of workouts** are made by hand or from a finished workout, which gives every done set as a target: 40, 45 and 50 kg stay three different numbers, and they can be cleared. Plan puts a template into the plan as a workout for a day. A workout started from a template is a copy. Its sets are empty, the targets stand beside them as hints and count nowhere, and later changes of the template do not touch it. Repeat this workout does the same without a template and without targets. These are not the templates of days and weeks in Planner. Six ready programs under the templates (push, pull, legs, upper body and two of 5x5) become your own when you add them.
- **A little more weight** is offered in a workout from a template when last time every set reached its target reps, and its target weight if there is one: 2.5 kg or 5 lb on top of last time. It is a button that fills only empty weights. Nothing is offered after a missed set or while the weights of last time are not clear.
- **Progress of an exercise** is on its card: the best result so far, the last 4 weeks next to the 4 before, and the last 30 workouts as a chart and a list, by reps, load or volume. Only marked sets of finished workouts count, and weights that are not clear are not compared. A personal record is more than on all the days before: the first result is a starting point, as much as before is not a record, and of two workouts on one day only the best can be one. Records are not stored, so a corrected or imported workout changes those after it. A one-rep max can be estimated from a set of 1 to 10 reps by Epley and Brzycki. It is only an estimate and is never a record. In an unfinished workout Copy last time fills the empty sets with the reps and weights of last time, without marking them as done.
- **Exercises** are picked from the catalogue: the field under a workout finds them by name, the last ones first, and creates one that is not there. Other case, spaces and known spellings (`pullups` and `Pull-ups`) are one exercise. The card of an exercise has its last sets with links to the workouts, its muscle group, equipment and other names, in any language. A new name changes the catalogue, past workouts keep the old one, and results and skill steps stay. An exercise of your own takes the place of a built-in one with the same name. An archived exercise is not offered any more and loses nothing. Only an exercise of your own that no workout has can be deleted.

## Events and free time

**Add a task** can also add what is not a task. None of these are counted among the tasks of a day.

- **Event:** a meeting with a start and an end, on real dates. Nothing moves it but its own form: it is not dragged, and "Move apart" moves the task next to it.
- **Block:** time kept for a project or for rest. Tasks inside it take no extra time, and the block shows how much of it they fill.
- **Reminder:** a mark at a moment. It takes no time and reminds of itself if reminders are on, see below.

**Free time** is a card of Today with the windows that hold nothing yet, inside the hours for plans from the settings. Tasks without an hour are named apart. A window lists the open tasks that fit it, from the day, the week and the inbox. A task without an estimate gets one together with its place. If the window has been taken meanwhile, nothing changes and the new windows are offered.

**How full a day is:** the time taken and the estimates of tasks without an hour, over the hours for plans. 9 hours in a day of 8 are 112.5%, 1 hour over. What overlaps is counted once. Tasks and events outside those hours, and tasks of the week, are named apart.

**A day may end after midnight.** With 3:00 in the settings, at 0:30 Today still shows the plan of the evening, and its line goes on with the date of the next day. A task at 01:00 belongs to the evening before. Events and deadlines keep their real dates.

## Moving a task

The calendar button on a task, **Find time** in the inbox, or **Find another time** in its form, opens the ways to move it, each with its exact day and time: later today, tomorrow morning or evening, this weekend, next week, Someday. **Choose date & time** opens the form of the task instead, to set them by hand. It works on Today, in the inbox, the planner and the weekly review, and without a network.

- **Next available** lists up to three more free windows of the next 7 days, or of four weeks, and says why. A part of the day can be put first. The windows follow the length of the task, the hours for plans, the pause around plans and the deadline. With working hours in the settings, a task of a project looks in them and any other one outside them, and this can be changed.
- **The deadline never moves by itself.** If no window is left before it, that is said, with what can be done. A place after the deadline is marked.
- **A repeat** moves alone. "This and later" shows the next days of the series before and after the move first.
- If the window was taken meanwhile, nothing changes. Undo takes the move back.

## Reminders

**Settings, Notifications** turns them on. They come while the planner is open, in front or in the background: on the page as a card, and as a notification of the system if the page is hidden and this device allows it. A closed planner stays silent until there is a server.

- **What:** events and reminders of the calendar, tasks with an hour, deadlines, habits with a time (set in the form of the habit, on its days until it is done, or on any day until the goal of the week is reached; never in a pause or the archive), the end of a focus session, the weekly review. Each can be turned off.
- **When:** some minutes before an event or a deadline. A deadline without an hour has a time of its own. What was missed while the planner was closed is shown on return, if it is still of use.
- **Quiet hours** may go past midnight. What falls into them waits for their end or is skipped.
- Notifications of the system can hide what they are about. A press opens the entry. The test button says that the system took the notification, not that it was shown.

A reminder follows its entry: a task that was moved reminds at the new time, a finished one does not remind at all.

## Templates and Start my day

**Planner, Templates** keeps the days and weeks you start from. There are six to begin with: Regular workday, Interview preparation, Gym day, Productive weekend, Light day and Vacation. Each can be edited, duplicated, archived and deleted.

- **A day** is a list of tasks, events, blocks and reminders. Each takes place at an hour, some time after the day starts, after the item before it, or whenever there is room. An item may be left for when there is time, done in parts, kept inside certain hours or get a pause before it. Contradictions are named at once, next to an example on a day you choose.
- **A week** names a template for each of its days and lists results without a day. Nothing goes to the weekend unless you put it there. Before a week is planned any of its days can be changed for that week alone.
- **Save a planned day** makes a template of it. What was done, the time spent and invoices stay out. A task of a series can follow the series, and then no second one is made.

**Start my day**, next to the date on Today, plans the day from the moment it really starts. Later days have **Plan this day**. Until you save, it is only a draft:

- What is in the plan already stays: events, tasks done, the running timer, blocks. The rest goes around them. What had to move says from where and why.
- What does not fit is listed first: to the week, to the day without an hour, shorter, or left out.
- Every item can be moved in the list or by dragging, and the line at the bottom counts what is new and changed.

A second start shows only what differs. What you have changed by hand or done stays as it is. Undo takes back this one start, and a change of a template touches nothing that is planned already.

## Weekly review

**Planner, Review** looks back at a week and plans the next one. On Sunday evening, or when the planner is first opened after that, a line under the menu offers it: Start, Later (until the next day) or Skip this week.

1. **Results:** tasks done and the share of the plan, focus, habits, workouts and goal steps next to the week before. The numbers are put aside at the start and never change, only habits follow what is corrected until the review is finished. A task moved out of the week still counts in its plan. A star marks a week that the history of changes does not cover.
2. **Sort out:** what is not done, overdue first, by day or by project. Move each task to the next week or a day, send it to the inbox or Someday, complete it or leave it. Several can be set at once. Only the occurrence of that week is changed in a series, and it can be skipped if the same task comes in the next week anyway. A day with more than your working hours, or 8 hours without them, is pointed out.
3. **Next week:** what each goal got, its nearest milestone and next step, up to three results and two short notes.
4. **Finish** lists what will change and does it all at once. Until then the choices are kept in a draft, which can be continued later or deleted. A task opened by its name is changed at once and not with the draft. A finished review stays as it was, and Undo takes it back right after.

If a task was changed after the choice, on another device or in another tab, it asks to choose again.

## Insights

**Insights** opens from the day summary, the weekly review and search. It shows a day, 7, 30 or 90 days, a week, a month, a year or your own dates, next to a period of the same length before. An unfinished week is compared with the same days of the last one. The project and the direction narrow the reports down, and Back returns to the same period, filters and list.

- **Productivity:** tasks done, open and overdue, how often tasks were put off, deadlines kept and the days of the week. For one day it lists every task instead: the date and time it was done, its estimate and the time spent on it. A chart at the bottom shows the same tasks by the hour. **Day report** in the day summary on Today, or in the tasks card while the summary is folded, opens it.
- **Time:** planned and actual time, focus, and the hours of the day.
- **Goals:** what moved in the period and by month, goals with nothing for 14 days, and a rough date by the pace of the last 8 weeks.
- **Lifestyle:** workouts, weight and habits, and the last four weeks. Habits of set days and habits with a goal of the week are counted apart, the second over whole weeks only. Workouts have their days in a calendar, training days, workouts, sets and volume next to the period before, the best result of every exercise by reps, load or volume, personal records, and the sets of each muscle group. With no workouts in the period before it says No comparison. Every result opens its workout. A filter by a project or by another direction than Gym leaves the workouts out.

Every number opens the entries it is made of and says how it is counted. "Not enough data" is not a zero: it means there is nothing to count from yet. Moves, moments of completion and earlier plans are known only since the history of changes began.

**Planned and actual time.** The plan is what stood there when each week began, or right after a weekly review finished on that Monday. Tasks added later are not counted in it, only marked in the entries of their area. Without a history it is named Current plan. The actual time is tracked time and workouts with a length. Focus inside tracked time shows how concentrated it was and adds no minutes. Each entry belongs to one area: its project, else the direction of its task, else Unassigned. Entries that overlap are named, so that they can be corrected in Work, Time.

## Habits

- **Schedule:** specific days, or any number of days a week from 1 to 7. The week is Monday to Sunday. A day counts once and only with its whole target: 15 of 20 minutes are shown but add no day, and an extra day of one week does not make up for another.
- **This week** on Today has the habits of any days with what is done and what is left. They do not count in the day until one is planned for it: the name of the habit, or its cell in the week, opens **Plan for this day** and **Remove from day**.
- **Source:** by hand, or a finished workout, a measured weight, an entry of food. Such a day is marked by itself, whatever the habit is called, and a link leads to the entry. A mark by hand is still possible, and taking it away removes no entry. The goal of training days in Gym stays apart, **Use Gym goal** copies it.
- **An amount**, such as 8 glasses, is counted with − and + next to the name in the week of today. A press on a day opens it, and there an earlier one is corrected.
- **A changed rule** holds from a date and leaves the past as it was. A new goal of the week starts on a Monday, the next one by default.
- **Pause and archive:** those days ask for nothing and are not missed. If a week is left with fewer days than its goal, a smaller one is offered for that week alone. An archived habit keeps its history, goals and reports under **Archived**, and restoring it does not fill the gap with misses. Deleting removes the history.
- **Periods:** 7, 30 and 90 days up to the chosen day, and the year. The percentage of a goal of the week goes by whole weeks only, and the week that goes on stands apart.

A habit called Gym from an earlier version asks once whether workouts should go on marking it, and from which day. Until then they do not.

## Weight

One value a day, in kilograms or pounds. It is written down on **Lifestyle, Weight** or on the weight card of Today.

- **The numbers:** the last measurement with its day, the average of the last 7 days with how many of them were measured, and the same average 4 weeks before. A day without a measurement is left out and is never a zero. If both averages look the same, it says No change.
- **An earlier day** is chosen by its date or with Edit in the list. The day stays in the address, so a reload does not turn yesterday into today. A day ahead is not taken. A change and a removal can be undone.
- **The chart** shows 30 days, 6 weeks, 90 days or a year: the average as a line, measurements as dots. The list under it has the same numbers, and Show all adds those before the period.
- **A goal** by the weight is shown with its share. It goes by the last measurement, not by the average. Without one, Set a target weight opens the form of a new goal.

## Nutrition

**Lifestyle, Nutrition** is a journal of food by days: calories, protein, fat and carbs.

- **Products and meals to begin with** come with the app and are always there: in the example, in an empty planner and after a restore. They can be corrected and archived like your own, a product by a press on its name in the catalogue, and one of yours with the same name takes the place of theirs. They are listed in `src/entities/planner/model/growth/baseFood.json`: an entry added there, with an `id` that is never changed later, appears for everyone. Its picture is `src/pages/nutrition/ui/images/<id>.webp`, and until there is one an icon stands in its place.
- **Products** can be your own too. A product has a name and what its label says for 100 g, calories too: they are not worked out from the rest. A zero is a value, an empty field is not.
- **Add food** finds products and meals in one list, the recent ones first, or makes a new one, then asks for the mass in grams or the servings and shows what it comes to. An entry for today gets the time of the moment, an earlier day gets none, and it can be corrected. The same food can be added twice a day.
- **Meals** are recipes: a few products with their masses in the whole recipe, and how many servings that makes. Both sums are shown before saving, that of the recipe and that of one serving. It can be 0.5 of a serving too. A meal is one entry of the journal, with its products folded under it. Meals are not put into each other.
- **An entry keeps the label it was written down with**, and a meal also what was in it. A changed or archived product or recipe leaves earlier days as they were. Edit this entry changes the time, the mass, the servings or the products of that entry alone, Edit recipe counts only for what is added later. A removal can be undone.
- **Targets of a day** can be worked out from the body: sex, age, height, weight and activity by the Mifflin–St Jeor formula, for adults. It only fills in the form, and what was typed for it is not stored. For today the page and the card on Today say what is left. A target that is reached is not mentioned.
- **Repeat today**, on an entry of an earlier day, writes the same down for today, with what was really in it. Add food takes the recipe as it is now, and says so if a product of it is in the archive.
- **Targets** of a day are your own numbers for any of the four, none are worked out for you. They hold from a date until the next change, so a new target does not change the weeks before it. End targets stops them from a day on. Without one only what was written down is shown.
- **Week** shows the week of the chosen day for one of the four at a time: the sum of its entries, and the average over the days that have any. Days without entries have a dash and are not counted as zero. A column opens its day, and the table has all four numbers.
- **The day** is chosen in the header: by a step, by the calendar, or today by a press on its name. It stays in the address, like that of the weight. A day ahead is not taken. "No entries" means that nothing was written down, not that nothing was eaten.
- Sums are rounded only on the screen. There are no millilitres. The card Food of Today shows the total of the day, once it is added in Customize Today; hiding it deletes nothing.

## Goals

**Overview** lists the active goals: how far each one is, by when, and the next step with buttons to plan it. A goal opens on a page of its own, with its steps, skills, milestones, tasks of the week, time spent and recent progress. Up to three goals can be pinned to Today, in an order you choose.

Each goal is counted in one way:

| Way       | What counts                                                                 |
| --------- | --------------------------------------------------------------------------- |
| Checklist | Required steps of the goal: 21 of 50 is 42%                                 |
| Roadmap   | Steps of the chosen skills, each step once                                  |
| Number    | A sum of records, such as books or problems                                 |
| Frequency | Workouts or marks of a habit in a period, every time or different days      |
| Duration  | Tracked or focus time in a period                                           |
| Value     | The latest weight or record on the way from a start to a target, up or down |
| Milestone | One result, confirmed or not                                                |

- **Planning a step:** Today, This week or Choose date. A step has one task: planned again, it moves. Closing the task closes the step.
- **Skills:** one skill may serve several goals. A step whose skill is still locked says what to learn first.
- **Milestones:** a result with a date and a way to tell that it is reached. The date completes nothing by itself, and a moved milestone keeps its first date. Countdowns are added and changed on the same page. Milestones are shown in the calendar and in Countdown.
- **Completing:** always by hand, with a date and a result, at any percentage. A completed goal keeps its history and can be reopened. A paused goal leaves Today, the calendar and Countdown.
- **Roadmaps:** a map or a list of stages, on a phone the list comes first. "Show dependencies" adds what each stage comes after and what it opens.

### Python course

From the Python AI Engineer goal, **Open course** leads to the next available lesson. You can jump to its row to mark theory or practice and open the lesson text or the module it belongs to.

**Reading materials** opens **Reading → Goal related**. The program comes first, followed by texts in roadmap order. Shared texts appear once. Search includes these materials alongside the general catalog. The standalone Python Core intensive stays in **All books**.

**Goals → Python** shows thirty topics on two levels. A lesson has two marks, theory and practice, and its step in the roadmap is done once both are. Ticking the step, or closing its task, marks both.

- **Measures:** Knowledge is the share of lessons with the theory done, Implementation the same for the practice, Retention the average of your marks at the repeats (knew it 100%, partly 50%, not yet 0), Interview readiness the result of the last finished interview.
- **Repeats:** a finished lesson comes back 1, 3, 7, 14 and 30 days after it. A late repeat stands for the ones missed before it. The theory of the advanced lesson counts as a repeat of the intermediate one.
- **Interview:** the 60 questions one by one. You answer aloud and mark yourself, nothing is sent anywhere. It can be paused. A question without a mark counts as not known. The result is shown by module with the weak topics, and those can be asked again alone.
- **The advanced level** opens when the theory and the practice of all 30 lessons are done, an interview reached 80% in all and 70% in every module, and you have confirmed the prototype and the explanation of its architecture. The two thresholds are marked by the interview only. Before that an advanced lesson can be planned but not marked as done. The skills of the course, their order and their own steps cannot be removed, while names and notes can be changed and steps of your own added.
- **Plan lessons** spreads the open lessons over the chosen weekdays by the time you have in one day, and shows the days before anything is stored. What is planned already stays on its day, except for an interview or advanced lessons that would come before what opens them: those move behind it, and the dialog says so. An intermediate lesson takes 60 minutes, an advanced one 90, the interview 120.
- **Today** has a card for the course, added like any other card.

## Dragging tasks

- **Mouse:** drag a task to another hour or day. Drag its edge to change the length. Esc cancels.
- **Touch:** hold a task for a moment, then drag. A quick swipe still scrolls.
- **Keyboard** (day ribbon and week by hours): arrows move the focused task, Shift with arrows changes its length.

Overlapping tasks are highlighted while you drag, and every move can be undone from the message at the bottom.

## Work

- **Board:** three columns, To do, In progress and Done. Drag cards, move them with the arrows or press the three dots on a card and choose a column. Such a move can be undone, and Done completes the linked step too. On a phone the name of a column opens the list of all of them. It shows the same tasks as the plan, all together, in lanes by project, or for one project. Each project may have its own columns: names, order and number. Dropping a card into another lane changes its project. Of a repeating task only the nearest occurrence is shown.
- **Projects:** a client, a colour and an hourly rate, all optional but the name.
- **Time:** start a timer from a card, a project or the Time tab. One timer runs at a time and stays visible on every page. While it runs, the other start buttons name the timer that would stop, and the length of the stopped entry is said. Entries can also be added by hand. The week and the month are summed up by project, By hour shows the tracked slots on a grid of days and hours.
- **Invoices:** made from the tracked time of a project that is not billed yet, or from scratch. You choose which entries to bill, the time and the total are shown first, and nothing is stored until Create the invoice. Amounts are worked out from minutes, as in the time report. The next free number is offered, and a taken one is pointed out. Time goes into an invoice only once; deleting the invoice frees it, and deleting a line asks what becomes of its time. There is no tax calculation.

## Printing and PDF

The plan, the time report, Insights, Nutrition and invoices have a print button. Nutrition prints the chosen day with its journal, and its week. To print a day with its tasks, open **Day report** on Today and press the printer there. On a phone, tap the printer next to the dates in Planner. Choose "Save as PDF" in the browser's dialog. Printing always uses the light theme.

## My account

The avatar opens a menu with the dark theme, the profile and the settings. There is no sign-in: all of it stays on the device. Settings apply with Save, and Cancel or Esc leaves everything as it was.

- **My profile:** a name for the greeting, a picture, a location, a line for Today, the time zone, the 12- or 24-hour clock, the order of the date, kilograms or pounds, and the currency of new projects. Weight is always stored in kilograms. Tasks keep the time they were written with when the time zone changes.
- **Appearance:** light, dark or as in the system, and eight palettes: Terracotta, Raspberry, Forest, Lavender, Ocean, Espresso, Graphite and Sakura. Spacing, text size, corners, handwriting, the colours of weekdays and motion are here too, with a reset.
- **Calendar:** the view the planner opens with, the hours on the screen, the length of a new task, the step of dragging, working hours, week numbers, and whether to show empty weekends, completed tasks, overlaps and how full the days are. When a day ends, the days and hours for plans, a pause around them and the shortest free window are here too.
- **Focus:** three lengths, the one chosen at first, a break and a sound. A running session is not affected.
- **Python course** lets you hide the goal “Become a Python AI engineer” with its page and roadmap, or hide the course materials in Reading independently. Standalone Python texts stay in the library. Your progress is saved, and other goals still count any linked course skills.
- **Data and backup:** see below.
- **Keyboard shortcuts, About:** the keys, the version, updates and installing.

## Data and backup

- **Export all data** downloads one JSON file with the plan, the settings, the cards of Today, the picture and the history of changes. It is not encrypted and holds personal details and invoices.
- **Restore from a file** checks the file, shows what there is now and what there will be, and replaces everything only after a confirmation. A damaged file or one from a newer version changes nothing. A timer that was running in the copy can be stopped at that moment or kept running. The planner that was here before is put aside and can be brought back.
- **Products and meals** adds a JSON file `{products: [{name, kcal, protein, fat, carbs}], meals: [{name, servings, products: [{name, grams}]}]}`, the numbers of a product for 100 g. You see everything first, with a note where the calories of a label are far from what protein, fat and carbs come to. What has the same name in the planner stays as it is. A file with an error or an unknown field is not used at all.
- **Gym history** adds the JSON files of the old gym tracker to the plan, while a restore replaces it. A file is a list of `{date, exercises: [{name, sets: [{reps, weight}]}]}` or `{date, weight}`, in kilograms. Before anything is added you see what is new, what is here already and what has no sets, and you decide about a day that has another workout or another weight, which exercise a name is and what its weights mean. Weights that are not clear, for example of pull-ups with a counterweight, are shown and not compared until you settle them on the page of the exercise. A file with an error or an unknown field is not used at all. The same files bring nothing twice, even if a workout was corrected since. An import can be taken back: what you have changed since stays unless you mark it.
- **Tables** are CSV files of tasks and workouts for a period, only for reading. Weights in sets are in kilograms. One that was not written down is empty, and one whose meaning is not clear is marked. An exercise keeps its ID when its name changes.
- **History:** from this version on the planner records when tasks were added, moved, done, reopened and removed, and when steps and workouts were finished. Nothing is recorded about the example. When a task was done before that is not known.
- **Starting again:** remove only the example, reset only the appearance, or delete all local data.

The plan is kept in the browser's database (IndexedDB), the settings in localStorage. A plan of an earlier version moves by itself at the first start: the copy is compared with the original, and the original stays for a day. Changes made in two tabs at once are put together.

If the browser has no room, a notice stays until the changes are stored. If another tab stores its own version meanwhile, nothing is written over it: save a copy of each and choose the one to go on with. If the stored plan cannot be read, the app offers to download it as it is and never writes over it by itself. If the browser does not open the database, the app says so and does not show an empty plan.

## Installing on a phone or computer

A card at the bottom of Today offers to install the planner as an app. Chrome and Edge get a button, iPhone and iPad get steps for Safari. It can also be installed later from the settings, About. After the first visit the planner works offline and updates itself.

On iPhone the installed app has its own storage: entries made in Safari do not move into it.

## Running

```bash
npm install
npm run dev
```

| Command         | What it does                                               |
| --------------- | ---------------------------------------------------------- |
| `npm run check` | lint, FSD layers, formatting, types, React Compiler, tests |
| `npm run e2e`   | browser tests: desktop, Android                            |
| `npm run build` | build into `dist/`                                         |

`npm run e2e` needs the browser once: `npx playwright install chromium`.

Images for the install dialog and shortcuts live in `public/screenshots` and `public/shortcuts`. If the screens change noticeably, run `npm run build && npm run pwa-images`.

## Publishing

A push to `main` runs the checks and the unit tests, then publishes the site to GitHub Pages (`.github/workflows/ci.yml`). The browser tests do not run there, so run them locally. One-time repository setup: Settings, Pages, Source: GitHub Actions.

## Layout

- `src/app`: startup, routes, menu, search, account menu and settings, backup and restore, palettes, shared styles
- `src/pages`: one folder per page
- `src/widgets`: tabs shared by the pages of a section
- `src/features`: task and habit dialogs, the focus timer, time tracking, the install card
- `src/entities/planner`: planner data, rules and the example
- `src/entities/account`: the profile and the calendar settings
- `src/shared`: dates, time zones, dragging, on-device storage, icons
- `docs`: vision, plan and design
- `supabase`: a migration for later, not applied yet
