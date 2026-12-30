# Course lessons: the standard

This is the standard for every Intermediate lesson of the Python AI Engineer course: `public/library/engineering/python/python-ai-NN-<topic>-intermediate.md`. Lessons 01 to 10 follow it. New lessons are written this way from the start, and an edited lesson must still meet it.

The idea: **theory tied to interviews comes first, practice is short.** The reader prepares for interviews for an AI Engineer role, knows TypeScript well and learns Python.

The general rules for files, metadata and formatting stay in [the reading content guide](reading-content-guide.md). The rule there against questions and exercises does not apply to course lessons.

## Size

| Part                     | Target                                      |
| ------------------------ | ------------------------------------------- |
| Theory, code included    | 3300 to 4000 words                          |
| Practice, code included  | about 150 to 280 words                      |
| Whole lesson, by `words` | about 3700 to 4500 in `manifest.json`       |
| Time                     | 60 minutes: 40 of theory and 10 of practice |
| Interview questions      | about 20 in the theory, some in every topic |

Do not reach the size with filler. Add a question that is really asked, a trade-off or a runnable example.

## Order of sections

Use H2 for these sections, in this order, and no H1.

1. **О занятии.** A concrete problem of the support assistant and what the lesson adds to it.
2. **Распределение времени.** 00–05 Active Recall, 05–45 theory by topic, 45–55 practice, 55–60 questions.
3. **Active Recall.** Four questions about earlier lessons.
4. **Theory.** One H2 per topic, from three to six topics.
5. **Практика.**
6. **Что нужно уметь после занятия.** Six points.
7. **Контрольные вопросы.** Seven questions in English. The questions of the course's interview list for this topic must be among them.

## A theory topic

- An explanation of what it is, why it exists and when not to use it.
- A short runnable Python example, then its exact output in a `text` block. Compare with TypeScript where it helps.
- A paragraph that starts with `**Типичная ошибка.**`
- H3 subsections for what interviewers ask next: trade-offs, a comparison table, limits.
- An H3 `На собеседовании: <topic>` with at least two questions.

An interview question has this form. The question is bold and in English. The model answer is a quote in simple English of two to five sentences that can be said aloud. After it, where useful, one or two sentences in Russian: the follow-up question, the trap or what makes the answer strong.

```markdown
**What is the difference between flush and commit?**

> Flush sends pending changes to the database inside the current transaction. Commit makes them permanent. After a flush I can still roll back.

Приведи пример: после `flush` у объекта уже есть `id`, но при ошибке строка исчезнет.
```

Some questions may have only a short explanation in Russian after the bold question.

Each lesson also has one section `Как рассказать о …`, an H3 at the end of the last topic or a short H2 after it: a short answer in English about the reader's own project. It claims only what the lessons really build and names one limitation.

Topics of the Advanced level are named and defined in a sentence or two, not taught.

## Practice

- 10 minutes, two or three numbered steps with minutes. It continues the `support-assistant` project from the previous lesson.
- Give the data, the boilerplate and a check script. Leave to the reader only what the lesson teaches.
- Show the exact expected output. Do not include the solution.
- Where it fits, end with one small change that shows why the rule matters.
- Everything it needs is explained in this lesson or an earlier one.

## Language

Russian text with English technical terms, interview questions and model answers in English. Python lines are up to 80 characters. Theory examples use data other than the data of the practice, so that they do not give the solution away. No SVG, raw HTML or private data. Answers are never checked by AI. `python-core-001.md` is a separate text: do not link it to the course or copy from it.

## Checks before handing in

1. Run every example from the Markdown file itself and compare the output with the text.
2. Solve the practice, starting from the result of the previous lesson, and run its check script. Later lessons must still work with what this practice leaves behind.
3. Link a new lesson in `TEXTS` of `src/entities/planner/model/growth/course.ts`, in `course.test.ts` and in the text of its module.
4. Run `npm run format -- <files>`, `npm run library`, `npm run check` and `npm run build`. Open the lesson at widths 390 and 1440.
5. Say plainly what was not run, for example Docker.
