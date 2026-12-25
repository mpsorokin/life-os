# Design

A light, warm planner: a large thin date, white cards, handwritten notes.

## Colours

| Role | Value |
|---|---|
| Accent: header, "now", algorithms | `#b8432b`, or by choice `#a3263f`, `#2f6655` or violet `#5b3fa6` |
| Green: the Gym area, interview day in the year | `#22604f` |
| Ochre: frontend | `#a8701a` |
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
- Text from 15px, captions from 13px.

## Shapes

- Card: radius 24, padding 22–24, soft shadow. Header: radius 28. Menu and buttons: pill.
- Sticky tape: only on the note.

## Header

Five sections, the quick entry field that takes the rest of the width, search and the avatar. The theme and the accent are in the profile, behind the avatar. Search opens at the top of the screen, so the field does not move while the list below it changes.

## Phone

One column. Quick entry, search and the avatar at the top, five equal buttons at the bottom. The on-screen keyboard covers the menu, while dialogs and the message stay above it. The inbox is an icon with a number, hidden at zero. Order on Today: header, day summary, tasks, then the rest. Unfinished items go above finished ones.

## Violet

Changes the whole palette, not only the accent: a lavender background by day, plum by night. Personal turns pink so that it does not blend with the accent. The values are in `src/app/styles/base.css`, blocks `[data-accent='violet']`.

## Dragging

A lifted task is a thick glowing tile; on the day line it casts a beam down to the bottom. The step is 15 minutes. An overlap is shown with yellow hatching and a label with the minutes. The mouse drags at once, a finger after a short delay. A move can be undone from the message at the bottom.

## Deadlines and repeats

A deadline is written in the task caption: "by 28 December, 18:00". An overdue one is bolder and in the accent colour. In the grids, a task due on that day is marked with a flag. A repeat is the `repeat` icon in the caption.

## Board

The colour of a column shows its stage, not its position: not started is peach, in progress is lilac, done is green. A custom column takes the colour of its stage. A project lane starts with a dot in the project's colour.

## Printing

Always the light theme, without the menu and buttons (`src/app/styles/print.css`). Days and the month print in landscape; hours, the time report and an invoice in portrait. The invoice sheet is white on screen in the dark theme too.

## Dark theme

Follows the system by default, a button in the profile switches it by hand. The colours are matched to the light theme: a warm dark brown background `#1a1411`, cards `#29211d`, text `#f3e9e4`. The header stays coloured, and area colours are lightened for contrast. The values are in `src/app/styles/base.css`; add new colours there for both themes.
