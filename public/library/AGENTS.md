# LifeOS Reading Library — Agent Instructions

Apply these steps when asked to add a story, article, newspaper, tutorial or other reading material.

Do not create, add, or reference SVG illustrations in Reading Library materials.

Lessons of the Python AI Engineer course (`engineering/python/python-ai-NN-*-intermediate.md`) follow the standard in `docs/course-lessons.md` in the repository. It sets their sections, size, interview questions and practice, and it wins over step 4 below where they differ.

1. Inspect [the directory and metadata guide](README.md), [the catalog](manifest.json), nearby examples, Git status and branch. Respect existing work. Check whether publishing to the current branch is authorized. A push to main publishes the site.
2. Select the appropriate language and category directory. Create a new UTF-8 Markdown file with a unique descriptive kebab-case filename. Never overwrite an existing document unless explicitly asked.
3. Include all required YAML fields. Use a stable unique ID and real dates. Adapt this example.

```yaml
---
id: unique-document-id
title: Document title
description: Short description
language: fr
category: stories
level: B1
tags:
  - travel
  - culture
createdAt: 2026-12-25
updatedAt: 2026-12-25
---
```

4. Write the requested content using standard Markdown. Use H2 for sections. Include vocabulary, grammar explanations and translations when requested. Do not add reading comprehension questions, discussion or writing prompts, exercises or answer keys unless the user explicitly asks for them. Check the requested language, level, length and any source requirements. Do not embed binary data, Base64 assets, raw HTML or private information.
5. After the last edit, run these commands from the repository root in order. Replace the example path with the exact path of each new or edited document, separated by spaces. Always scope formatting to your own files.

   ```sh
   npm run format -- public/library/french/newspapers/journal-003.md
   npm run library
   npm run format:check
   ```

   The indexer validates metadata. CI also checks formatting across the project. If a document fails, fix it and repeat all three commands. Report unrelated failures without changing other files. Check the generated metadata, path, ID uniqueness and word count. Review heading order, tables, links and code fences. Inspect the document in the reader when available.

6. Review `git status --short`, the new file and the manifest diff. Stage only the exact document path and `public/library/manifest.json`. Inspect the staged diff. Preserve unrelated changes, including staged files. If the manifest includes unrelated edits, isolate them before committing or report the conflict. Do not modify application code.
7. For an authorized content commit, use a descriptive conventional message and explicit paths. For example, `git commit --only -m "content(reading): add french story about Phuket" -- public/library/french/stories/phuket.md public/library/manifest.json`. Observe the repository version hook. Do not change the app version by hand.
8. Push the content commit to the current authorized remote branch. Check its upstream and outgoing commits first. Never force-push, switch branches, include unrelated work or publish without authorization. If a commit or push is unavailable, preserve the files and report what remains.
9. Report the document path, reader URL (`/reading/<id>`), title, language, difficulty, word count (Han characters where applicable), commit hash and push status. Report deployment separately if verified.

## Example request

> Add a 900-word French newspaper at B1–B2 about a weekend in Lyon. Include a glossary in English and explain three verb tenses with examples from the article.

Choose the next unused issue number under `french/newspapers/`. For example, if issue 003 is next, use `journal-003.md`, ID `journal-003`, language `fr`, category `newspapers` and level `B1–B2`. Count the article separately from the glossary and grammar notes when checking the requested length. The catalog estimate includes every section. After indexing, verify that `/reading/journal-003` opens the issue.
