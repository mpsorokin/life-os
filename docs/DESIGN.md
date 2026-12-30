# Design

A light, warm planner: a large thin date, white cards, handwritten notes.

## Colours

| Role | Value |
|---|---|
| Accent: header, "now", algorithms | `#b8432b`, or one of the palettes below |
| Green: the Gym area, days of events in the year | `#22604f` |
| Ochre: frontend | `#a8701a` |
| Blue: Python | `#3f7fb5` |
| Lilac: personal | `#75628f` |
| Peach tiles | `#fae3d8` |
| Menu | `#f7dfd2` |
| Text / secondary text | `#2b211d` / `#7b6d66` |
| Lines | `#eee3dc` |
| Background | `#eee3dd` at the top, fading into `#f8f3f0` |
| Bottom bar on the phone | `#33231d` |

A colour stands for an area and is the same everywhere: in tasks, on the day line, in the tree. Large coloured cards (the Today header, the gym week) always use the chosen accent, `var(--accent)`, not the colour of the area.

## Fonts

- Onest: the whole interface. Large numbers are weight 200, card headings are 620, 18px.
- Caveat 600: short notes only. No more than two per screen.
- Text from 15px, captions from 13px. Small text has three sizes: `--size-xs` (13px) for captions and numbers of a chart, `--size-s` (14px) for the second line of a row, `--size-m` (15px) for text next to the main one. There are no half sizes. Larger ones are written as `calc(17px * var(--text))`.

## Shapes

- Card: radius 24, padding 22–24, soft shadow. Header: radius 28. Menu and buttons: pill.
- Sticky tape: only on the countdown note.

## Shared parts

Look here before writing a new style. The classes are in `src/app/styles`: they load before the pages, so a page only adds its place and its paddings.

- Classes in `patterns.css`: `row-title` and `row-note` (the two lines of a row), `pills` and `pill` (small choices), `link-button` (a button that reads as a link), `box` and `box strong` (a note inside a card, the strong one with an outline), `number-table`, `tile-grid` with `tile`, `float-bar` (buttons for the chosen rows), `field-hint`, `sr-only`.
- Components in `src/shared/ui`: `IconButton` (a picture alone, the name is required), `Check` (a checkbox with its text), `ShareBar` (a share of something, in the colour of a `tinted` parent), `Fold` (something long behind one line with `+` and `−`, drawn only once it is open), `EmptyCard` (instead of an empty list).
- `SectionTabs` in `src/widgets/section-tabs`: the pages of a section next to its title. On a phone they take one line and scroll if they do not fit.
- The name of a class is global. A page starts its own classes with its own word, `goal-`, `invoice-`, and does not restyle a shared class or a bare tag outside of itself.

## Widths

A layout changes at 640px (a phone), 800px (what needs two wide columns), 1000px (one column, the menu goes to the bottom) and 1240px. A new style takes one of these. The header tightens at 1160px. The narrowest phones have adjustments at 430px and 350px.

## Header

Five sections share the header with quick entry, search and the avatar. Work opens from Planner next to Inbox. Gym opens from Lifestyle next to Habits. The parent stays highlighted while the local tabs switch views. The avatar opens the theme switch and settings. Search accepts a section and page together, such as “gym templates”, and shows the path “Lifestyle → Gym → Templates”. In Reading the texts come first. A result outside the open shelf says In all documents, and Search the library stands above Create the task.

The empty quick entry says Add a task, and an example of what to type stands under it only while it is in use: an example inside the field looks like a task that is there already. Its button names the place the task goes to.

Under the text are two quiet rows, Plan for and Deadline, each with its value on the right. A press opens the fields of one of them in place. What is set there by hand stays while the text goes on. If the text then names another day, a line in the accent colour asks which one to take, and its two buttons name both: Use Wed, 30 December, Keep Sat, 2 January. A plan that ends after the deadline is named right above the button. When there is little room above the keyboard or the menu, the rows scroll and the button stays. The first Esc closes the fields, the second clears the text.

## Phone

Quick entry, search and the avatar sit above one column of content. Five equal buttons form the bottom menu. The on-screen keyboard covers the menu, while dialogs and the message stay above it. The inbox icon shows a count when there are waiting tasks. Today starts with the header, day summary, day line, tasks, habits and focus. The user can set a different order for the phone. Unfinished items go above finished ones.

What comes next today is in the red card, so that it is seen without scrolling. If it is the main task, only its hour is added to it. Next to Done of the main task is a quieter Focus, on a phone an icon alone, so that the name keeps its room. During the session it shows the time left, and in a pause the word Paused in a dashed outline. The heading of the timer says Focus paused too, over a paler clock. The arrows of the week stand under the days, with the dates between them, and a swipe does the same. Of the day summary the ring, the three numbers and the load are shown, and Details has the rest. The year begins with an index of its months, and the week with its dates.

## Week on a phone

The period and the print button sit above two rows of links. Days, Hours, Month and Year share the first row. Work, Inbox, Review and Templates share the second. The links keep their positions across Planner, including the four Work views. The period arrows and progress sit below them. Year opens at the top, with a month index for jumping to a specific month.

A dot under a date marks a day with plans. The dates stay in view when scrolling. While a task is held, the dates get dashed outlines and accept the task without scrolling. The top three and the tasks of the week each take one line with their count. The phone shows the selected day. Show the whole week expands the other days and keeps the selected day just below the dates. Printing includes the whole week.

## Compact look of Today

The look of a new user. Whoever used the planner before it keeps the usual one, and Customize Today changes it for a computer and a phone apart. The date is one low band. Switched on over the usual cards it puts the tasks first; an order of the user's own stays, and a hidden card is not brought back.

- On a phone the summary is one line with the ring and three numbers, and opens on a press. A day that holds too much says so while the line is closed. Tasks shows the first three open ones and Show all with the real number. A task past its deadline is never folded. At 390 × 844 two tasks stand above the menu.
- On a computer the summary is a card between Tasks and Habits while Tasks is the first card and small. Otherwise, and up to 1000px, it is the same line as on a phone.
- The next task is marked Next in its row. The red card names it only if it is not among the tasks in sight, or is an event.

## Forms in a dialog

The buttons of a form stay at the bottom of its dialog, above the on-screen keyboard, and the fields scroll behind them. In a task and an event they are Save, Cancel and, at the other end, Delete. What is wrong is written right under its field. Two fields in a row go one under the other where a date would be cut off.

## Inbox

One white card with the tasks to sort out, Someday in a second one below. A task has one way to a time, Find time, and the form is behind Choose date & time in that dialog: it opens with the day and the length chosen there. The buttons of a task stand in its row on a wide screen and under its title on a phone. While several are being chosen the rows turn into checkboxes, and the buttons for them stay in sight at the bottom. Choose several stands next to the number of tasks. A task that a filter hides is chosen no more.

## Moving a task

One dialog with a list of plain tiles: the name of the move, then the exact day and time under it. A move with no room is an outline with the reason and cannot be pressed. "After the deadline" stands in the tile in the accent colour and in words. On top are at most three windows that keep the deadline, then what has no hour and another day. The other windows are folded behind Look for another window, with the hours and the parts of the day as switches, and none of them is in the list above. If nothing keeps the deadline, they are open at once. Moving a series is the only choice with a second step and a filled button.

## Reminders

A white card with an outline of the accent colour, under the header on the right, on a phone across the whole width. It covers nothing at the bottom, where the message with Undo is. At most three at once, the newest first. They do not leave by themselves while they are of use. What the page already shows in its own way, such as the end of a focus session or the line about the weekly review, gets no card.

## Weekly review

The offer is one line of text under the menu, never a dialog. The four steps are a switch like the tabs of a section, any of them can be opened. The two weeks are a plain table with thin lines: the reviewed week in bold, the change in words and signs, not in colour. What will happen to a task is chosen in its row, on a phone under its title, and nothing there moves it at once. A task opened by its name is changed at once, and the page says so, and the bar for several tasks stays in sight at the bottom. Too much for a day and a choice to make again are in the accent colour. The filled button is for the next step only.

## Insights

One group of reports at a time on any screen, chosen with the usual switch. The period and the filters stand in one row above everything they apply to. A main number is large and thin, with the comparison in small text and one link to its entries. The difference is written with a sign, never in green or red: less time is not always worse.

In the charts what was planned is pale with an outline and what happened is filled, so they differ without colour. Columns are for days, paired bars for plan and actual time, a line with dots for weight. The column under the pointer is read out above the chart, and every chart has the same numbers as a table. The hours of the day are all named, upright where the columns are narrow. A bar takes the colour of its project or direction, other charts use the accent.

The days with a workout are a page of a calendar for up to six weeks, and a column for a week in a longer period, so a year fits a phone. A filled day had a workout, a dot in it says there were more. Reps, Load and Volume are the usual switch above the exercises. A record is named in words, and what has nothing to stand next to says No comparison in place of a number.

One day has no charts in Productivity. Above the main numbers is a plain table of its tasks: the time each was done with the date under it, the estimate and the time spent, with a dash for what nobody measured. Done ones come first, in the order they were done, and the total is the last row. Under the numbers is the same day by the hour, a row for a task: the plan is pale with an outline, tracked time is filled with the colour of the area, focus is a thin line under it and a tick stands where the task was done. The hours are said in words under each name. What has no hour is only counted.

## Templates and Start my day

The button next to the date is a small pale pill on the red card, never a second filled one. The draft has the list on the left and the hours on the right, on a phone the list alone, with the hours folded under it. What does not fit comes first, in an outline of the accent colour. What is in the plan already is grey and has no pencil; what is new has its colour. The numbers of changes and the only filled button stay in sight at the bottom, and next to them what is left out or goes to the week, as a link to those rows. In the draft of a week each day opens under its row with the same list. In the editor an item is one line until it is opened, and a contradiction stands under it in words with a sign.

## Gym

The open workout is on the left, the goal of the week and the journal on the right. On a phone they follow in that order. Another unfinished workout is a white card with Resume: above a past workout, where Resume is the filled button, and below an unfinished one, where Finish is. The journal has one line of name and one of numbers for a workout, and the open one has its name in the accent colour. Right after Finish a tinted box says what was recorded, the records and the steps it has closed; it is gone once another page is opened. A finished workout is corrected in a dialog, so nothing changes until Save.

A set is one row: its number, last time in grey, reps, weight, a round mark and a cross. On a phone and in the dialog last time goes under the fields. An empty field has only a dash, so nothing in it looks like a result. Use last, an underlined link after last time, fills the two fields of an empty set and marks nothing. In a workout by a template the target of the set stands before last time, darker. A done set has a green outline, and reps are filled with green when last time had no set with as much weight and as many reps. What is wrong is said under the row in words. Finish opens an outlined box in place of the button: what was done, the length to correct, and the sets without a mark.

A workout that goes on has its clock in an outlined box that stays at the top while the sets scroll: the time in large thin digits, pause, and the set that comes next. The rest is a second row in it, there only when it is offered or running. The end of a rest is said in words, once. An exercise whose sets are all done folds into one line with its results. What can be done with an exercise stands under its sets. A superset has one green line along its exercises and letters before the numbers of the sets: A1, B1.

Up next is a white card with one planned workout: its name, the day with the hours, the template. It stands above the other ways to start while nothing is open, below the unfinished workout and above the goal of the week otherwise. The filled button is Start planned workout, only on its day, and then Start without a plan is a pale one. That one is not called empty: it takes the exercises of the last workout. Those of the last week that were not started stand below in rows with Move and Skip: a plan is never shown as a result. On Today the same workout is one name and one line under the days, and the link at the bottom changes with it: go on, start, open the gym, or open the plan on the page of another day. The week is counted in training days, and two workouts of a day are one. An open workout names the task it was planned as; before Finish the task to close can be chosen, and a deletion says first what becomes of it.

The numbers under it are for the last 90 days, and one list in the heading of Training overview has 180 and 360 days and Own dates, which adds two fields with a calendar beside it, under it on a phone. The other cards that go by it name both dates. A period without a workout offers Show all time, which fills in the dates of the first and the last record. More than 60 dots of a chart are drawn small and under the line, so that the average stays in sight.

Journal, Exercises and Templates are a switch next to the title. The catalogue has the list on the left and the chosen exercise on the right, on a phone one of them at a time with a link back. In a workout the exercises found lie over what is below the field, so nothing moves. The chosen one has a tint and an outline, and Create comes last, after everything that was found.

The page of an exercise begins with its name and a pencil, then the progress, then the estimate of a one-rep max and Archive, on a phone in this order one below the other. A latest result as good as the best one says so in words. The estimate is folded and says that it is an estimate. Copy last time stands next to Add a set, only while a set is empty.

A template of a workout is a white card like that of a day: the name, how much is in it and when it was used, the first exercises with their targets, then Start as the filled button and Plan as a pale one, which opens the form of a task. While a workout is unfinished there is no Start, and one card above them all has Resume. In the editor every set is a row with the target reps and weight, and an exercise has two arrows for its place. A superset moves as a whole. An archived exercise says so in words and offers to replace it. The ready programs are folded under the templates, the same cards with one pale button, Add to my templates.

## Habits

The week is a grid of circles. A filled one is done, a tinted one is asked for on that day, an outline is a free day and says nothing bad, a thick outline in the colour of the habit is a day planned by hand, a faint one is a pause or the archive. The goal of the week stands in words under the name: "2 of 3 days, 1 to go". More than the goal is written as it is, "4 of 3", while a bar stops at its end. A plain habit is marked by one press. A press on an amount opens its day, so it never goes back to zero by itself, and a full day keeps its number under the check. An amount of up to 10 is counted in the week of today: "Today · 3/8 glasses" with a minus and a plus next to the name, under it where there is no room. Below 375px the grid takes the whole width of its card, and the circles get a little smaller to leave a gap. The place to press stays 44px high and as wide as the day. When fewer days are left than there is to do, both numbers are given and nothing is called missed.

On Today the habits of any days are a group of their own under those of the day. The ones that have reached their goal are folded behind one line, but not the row that was just marked. What a day is marked by is a quiet underlined link: Manual, From Gym, From Weight, Food logged.

A card has the rule in words, five weeks as bars, a switch of the period and the number of days done, which opens the list of weeks. A question, such as a goal for a short week, is a box with an outline of the accent colour. Pause and Archive are plain buttons, the archive is a switch in the header that appears with the first archived habit.

## Weight

On the left the day to write down with its field, the last measurement in one line, the average in large thin digits and the goal; on the right the chart and the list under one switch of the period. On a phone the left column comes first. The heading of the form is Today or the date that is being corrected, and Back to today stands under it. Every number says which days it is of. A change is written in words, never in green or red, with the days and the number of measurements of what it is compared with: last week or four weeks ago, by a switch. Edit is a pencil at the end of a row, and on a phone the row stays whole without scrolling. The weight card of Today has the same field, but only on the page of today.

## Nutrition

Four cards: the day and its week side by side, the journal and the catalogues under them. From 800px down it is one column: the day, the journal, the week, the catalogues, so what was just added is seen under the total. The day, the week and the catalogues stand on the pale surfaces of the palette, `--day-a`, `--day-d` and `--day-c`, the journal on `--empty`, each a little deeper towards its lower corner and without a shadow. They follow the palette and the theme, and none means good or bad.

This page has a look of its own, taken from its mock-up: the large numbers are weight 550 and not 200, the headings are 25px, 22px on a phone, and what is chosen in a switch is filled with the accent, like Add food and the columns. The day is one pill in the header: a step back, the day, which leads back to today, a calendar for any earlier day, a step forward. On a phone it takes a row of its own, under the title and the sections.

The card of the day has its name in the middle, on the left from 1000px down, the calories as the large number, then up to three pictures of what was eaten, then protein, fat and carbs in three equal lighter places, each with a small dot, and Add food. What is inside a meal is not shown as a picture again, and of three a meal takes the middle. Without a picture the card is shorter: a picture of other food never takes its place. A day without entries says so and shows no zero calories, it has only its targets then.

A target stands after its number in small text, "of 2000 kcal", without a percentage or a word about how good it is. In the week it is the pale column behind the filled one. The large number of the week is the sum of the chosen nutrient, with the days logged and the average under it; for one day there is no average, it would be the same number. Each column has its number over it, a day without entries a dash. The columns are buttons, and the chosen day has its name in full ink. The table takes the place of the chart, with the way back above it, and gives it back with the same nutrient. What is left for today is one line of plain text under the numbers. A reached target goes from it without a word, and nothing turns red.

An entry has its picture, the name, the amount and the time, and the calories with the pencil on the right. Show macros adds protein, fat and carbs under every name. A meal is one row like a product, with its products folded under it along a thin line and Edit recipe at their end. The pencil corrects the entry, and the two dialogs say in their first line what they change. An earlier day has one more button in a row, Repeat today; on a phone the name then takes a line of its own.

Meals and Products are a switch in one card. A meal has the numbers of one serving, a product those of 100 g. A row has one button: the pencil of a meal opens its recipe, the plus of a product asks how much before anything is written down. The name of a product opens it for a correction or the archive. Food without a picture has a pale disc with an icon, an apple for a product and a fork and a knife for a meal. From 350px down the pictures of the rows go first.

Adding is one dialog at the top of the screen with three steps: find, make a new product or meal if needed, say how much. Products and meals are one list. Next to a name is a small outline with Recipe or Product, under it the calories with what they are of, “640 kcal / serving” or “364.4 kcal / 100 g”, and for a recipe its first two products and the number of the others. The other nutrients are in the step with the amount, once, for as much as is typed. Back to the list keeps the chosen row. Under the list are two buttons, for a new product and a new meal. Back returns to the list with what was typed. The day it is for stands under the title in every step. In a meal a product is a row with its name, a field for the mass and a cross. The search for one more takes the place of the form and gives it back as it was.

In the targets the numbers from the body are folded above the form, with the result in words and a pale button that fills in the fields. Under the numbers it says from which day to which they hold. End targets is a button of its own, so empty fields end nothing. Edit of an older row asks first if something typed is not saved.

## Reading library

A dark room of its own in both themes: graphite `#171816`, surfaces `#212320`, cream text, a mint accent `#9ed9b9`. The values are in `src/pages/reading/ui/library.css`, and the dialogs opened from it take them too. Titles are set in a book serif, `--book`, everything that is pressed in Onest. The reader keeps the colours of the planner. A block of code has a quiet copy button in its top right corner, which turns into a tick for two seconds and stays in place while a long line is scrolled.

The sidebar lists All books, Reading, Favorites, Completed, Goal related, languages and saved shelves with their counts. At 1000px and below the library uses tabs above the list. Goal related appears when linked texts are visible. It follows roadmap order and opens from the goal as well. A library search also finds these texts. The search and filters stay in sight above a long list.

Started books stand on one wooden board with their covers to the reader, at most six, the last opened first. The board is gone while something is looked for. The catalogue is a list with a small cover, or a grid. Where the list itself has less than 760px a row is a cover, a title of up to three lines and one line about it.

A cover is drawn from the metadata, never a picture: the colour is the language, the frame is the type, the emblem is the topic. The colour is always doubled by the code on the cover and the name of the language in words.

What is chosen stands above the list as labels that can be taken away. A shelf is opened with its rules in the same labels: they can be changed for a while, and Save to the shelf appears only then. On a phone the filters come up from the bottom.

## Reading aloud

The headphones in the bar of the reader open the player and start it, and close it again. The player is a white card that stays in sight at the bottom, above the menu on a phone: the slider across the whole width, then start again on the left, back, play and forward in the middle, the speed on the right. Play is the only filled button. A text that was left goes on from the same sentence, and Start again is the way to its beginning. The position is shown by the slider alone, without a count in words. A missing voice is said in words above the slider.

## Import of the gym history

A dialog over the settings, like a restore, but wider. What has to be chosen before the import comes first, in an outline of the accent colour, each line a link to its field, with the way to take the import back. Then the numbers: to add, already here, left out. Files with errors stand above them in an outline of the accent colour, and nothing can be added until each is left out. What has to be decided is a row with the day on the left and a switch on the right, and what stands there at first never replaces anything. Each exercise has two lists under its name, one below the other on a phone. The main button says how much it adds. Imported weights that are not clear say so in words next to the sets, never by colour alone.

The import of products and meals is the same dialog, narrower: the numbers, then each new product with its label and each meal with what is in it. A label that does not add up says so under it.

## Goals

A goal takes its own colour for the heading, the bar and the checkboxes. Its page has the numbers and the buttons in one card across the top, then two columns, one from 1000px down: steps and skills first, then what is next. A section with nothing in it is not shown. The percentage is small, next to the bar. The form of a goal says in a tinted box how far it would be now with the chosen way of counting. A milestone in the calendar has an outline and no fill, so that it is not taken for a task.

A roadmap is a map on a wide screen and a list of stages on a phone, with the chosen skill opened under its row. What a closed skill waits for is links to those skills. Either can be switched to the other.

## Cards of Today

Three columns on a wide screen, two from 1240px down, one on a phone. A small card takes one column, a medium one two, a large one the whole width. Each card goes to the first free place after the previous one, so a short card leaves no hole below it. A new card has a heading, at most one large thin number and one link at the bottom. A list of what is ahead counts from today, and on another day its caption says so. The time left to the next task is only on the page of today. The rest follows the chosen day.

The lists of the Tasks card show five tasks at a time. The pages are two quiet arrows with "1 / 2" between them, on the right in the row of the add button, and only when there is more than one. The order stays: open tasks first, done ones on the last pages. Day report stands in the heading, before the number of tasks, only while the day summary with the same link is folded, and a day ahead has none. The printer is on the page of the report.

The top three is the same block on Today and above the days of the week, where the three stand side by side. Its thin accent numbers are the order. The countdown is the only handwritten card: the event and the days, then plain text. The note of the day is an ordinary field, not handwritten.

In the editor every card has a dashed frame with its controls. Under them is the top of the card itself, faded and not reacting. Save and Cancel stay in sight in a bar at the top. Save names the screens it stores, a changed one says so in the switch, and leaving with changes asks first.

## Palettes

| Name | Accent | Key |
|---|---|---|
| Terracotta | `#b8432b` | `brick` |
| Raspberry | `#a3263f` | `berry` |
| Forest | `#2f6655` | `pine` |
| Lavender | `#5b3fa6` | `violet` |
| Ocean | `#3269a8` | `ocean` |
| Espresso | `#765143` | `espresso` |
| Graphite | `#41454d` | `graphite` |
| Sakura | `#b05577` | `sakura` |

The keys are stored on devices and do not change. Terracotta, Raspberry and Forest share the warm background and change only the accent. The others change the whole palette, by day and by night. In Lavender, Personal turns pink so that it does not blend with the accent. White text on an accent has a contrast of at least 4.5; in Ocean and Sakura the Today header is a shade darker for the same reason. The values are in `src/app/styles/base.css` (Lavender) and `src/app/styles/palettes.css`. Colours of areas and projects stay the same.

## Looks from the settings

Sizes in the styles are multiplied by variables: `--space` for the space between and inside cards, `--text` for text, `--round` for corners, `--hand` for handwritten notes. New styles use them too: `calc(16px * var(--text))`. Tap targets stay at 44px in any density. Printing ignores all of them.

## Settings

A dialog with the sections on the left. On a phone there is a list of sections, then one section with a Back button. The preview at the top of Appearance shows the choice, the planner itself changes only after Save.

## Warnings about data

Changes that were not stored: a card with an accent border under the menu, on every page until they are stored. If another tab has stored its own version meanwhile, the same card offers a copy of each and then the choice. A plan that cannot be read: one card instead of the whole app, saving the data first, deleting it last and in two steps. A restore and a deletion open a dialog over the settings that says what changes, and the way back stands next to the main button.

## Dragging

A lifted task is a thick glowing tile; on the day line it casts a beam down to the bottom. The step is 15 minutes. What is not dragged looks different: an event has a solid edge (white on the day line, a thick left side by the hour) and small corners, a block is outlined with dashes and pale inside, a reminder is a bell. How full a day is stands under its date in small text, and an overload is named by its length, not only by colour. An overlap is shown with yellow hatching and a label with the minutes. The mouse drags at once, a finger after a short delay. A move can be undone from the message at the bottom.

## Deadlines and repeats

A deadline is written in the task caption: "by 28 December, 18:00". An overdue one is bolder and in the accent colour. In the grids, a task due on that day is marked with a flag. A repeat is the `repeat` icon in the caption.

## Board

The colour of a column shows its stage, not its position: not started is peach, in progress is lilac, done is green. A custom column takes the colour of its stage. A project lane starts with a dot in the project's colour. In the head of a column are its name, the number of cards and a pale Add, which is under the cards as well when there are more than five; Done has no Add. The form it opens says where the card goes, “Board · In progress”. The three dots of a card, apart from its timer, list the other columns. Done says there that it completes the step too, if the task has one. The card goes to the top of the column, the board stays where it was, and the message has Undo. Up to 800px one column fills the screen with the edge of the next one, and its name opens the list of the columns with their numbers. Choosing one moves the board sideways and leaves the page where it is. A column there is as high as its cards, and all are of one height while a card is dragged. How to move cards is behind a small button next to the title. The form of a task from the board has a list of its columns too.

## Printing

Always the light theme, without the menu and buttons (`src/app/styles/print.css`). Days and the month print in landscape; hours, the time report, Insights and an invoice in portrait. A long list of tasks goes on to the next page between its rows. The name of the file says what is in it and for when, “Nutrition, 27 December 2026”, “Invoice 12, Acme”, the title of a text: a page gives it with `usePrintName`, and its tab has the same name. Of the report for one day the table and the chart by the hour are printed, without the main numbers and the day before. The invoice sheet is white on screen in the dark theme too.

Nutrition prints a sheet of its own (`FoodSheet.tsx`), not the cards of the screen, in portrait: the total of the chosen day on the pale surface of its card, the journal as a table with the products of every meal under it, then the week. The week is a table with a bar of calories in every row and a line where the target of that day is, and it is left out when only this day was written down. A meal is never torn between two pages.

## Invoices

The time to bill is a list with a checkbox in each row, all of it chosen at first, with the total under it. Time is written in hours and minutes and the amount is worked out from minutes, so it is the same as in the report. A removed line asks what becomes of its time: free again or left billed.

## Dark theme

Follows the system by default, a button behind the avatar switches it by hand. The colours are matched to the light theme: a warm dark brown background `#1a1411`, cards `#29211d`, text `#f3e9e4`. The header stays coloured, and area colours are lightened for contrast. The values are in `src/app/styles/base.css`; add new colours there for both themes.

The outline of an empty mark and of a field is `--edge`, at least 3 to 1 on the cards, the page and the days of the week in every palette. `--ring` and `--field` are paler and are for charts, dashed places and lines.
