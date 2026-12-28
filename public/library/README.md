# LifeOS Reading Library

The catalog opens at `/reading`. Each document has a stable address such as `/reading/phuket`. The app adds the configured GitHub Pages base path. Everything under this directory is public after deployment. Keep private notes and secrets elsewhere.

## Add a document

1. Choose a directory below. Create a UTF-8 file with a lowercase kebab-case name such as `french/newspapers/journal-003.md`. Use a unique ID and keep it even when moving the file. The ID links the text to its reading progress on each device.
2. Start the file with the following YAML structure. Replace every example value. Quote text that contains a colon followed by a space. Write the article below the closing delimiter.

```markdown
---
id: journal-003
title: Le journal du matin
description: A short French newspaper about morning markets.
language: fr
category: newspapers
level: B1–B2
tags: [markets, food]
createdAt: 2026-12-25
updatedAt: 2026-12-25
---

## Au marché

À six heures, les premiers clients arrivent.
```

3. From the repository root run `npm run library`. Check the generated record in `public/library/manifest.json`. Fix any reported file or field and rerun. The script runs automatically before `npm run dev` and `npm run build`. If dev is already running, rerun the script and reload the page.
4. Open the catalog, search by title, then check the document at `/reading/journal-003`. Review the diff. Publish the Markdown and the regenerated index together. The main branch deploys via GitHub Pages. A successful deployment makes the text available on other devices.

| Directory         | Typical language | Category    |
| ----------------- | ---------------- | ----------- |
| french/newspapers | fr               | newspapers  |
| french/stories    | fr               | stories     |
| chinese/stories   | zh               | stories     |
| chinese/grammar   | zh               | grammar     |
| engineering       | en               | engineering |
| general           | en               | general     |

## Content contract

- The nine fields of the example are required. Use a short language tag such as `fr`, `zh` or `en`, a lowercase kebab-case category and a descriptive difficulty such as `HSK 2` or `Advanced`. Tags are an array of nonempty strings, possibly empty. Dates use YYYY-MM-DD. Keep the creation date and advance the update date when editing.
- Use letters a–z and digits separated by single hyphens in paths and IDs. Reserve `constructor`. The indexer skips only the root README.md and AGENTS.md. It rejects symlinks, duplicate IDs, invalid paths or fields, invalid UTF-8 and missing content.
- The reader supplies the page title. Start sections at H2. GitHub-flavored Markdown supports tables, lists, quotations, links, fenced code and images. Name the language of a code block after the fence, or it stays plain: the list is in `src/pages/reading/model/highlight.ts`. Give images alternative text. Relative image paths resolve beside the document. Raw HTML is disabled. Avoid binary and Base64 content.
- `audio` is optional: the path of a recording from this directory, such as `french/stories/phuket.mp3` (mp3, m4a or ogg). The indexer checks that the file is there. The voice of the device needs no field.
- A document needs no picture. Its cover is drawn from `language`, `category`, `tags`, `title` and `id`, see `src/pages/reading/model/cover.ts`. A three-digit end of a newspaper ID is its issue number.
- The generated JSON array is sorted by path. Each record adds `path`, `words` and `minutes`. Estimates count each Han character as one unit and other words as one unit, at 300 characters or 200 words per minute. Counts include section headings. Never edit the index manually.
- The catalog searches titles, descriptions and tags. It downloads only the index until you open a document. Markdown stays outside JavaScript and PostgreSQL.

## Storage and offline use

Open the production app online first so the service worker can install. The app saves the latest valid catalog and each opened Markdown file in IndexedDB. A network failure can show a saved copy with a warning. A new document needs a first online visit. Remote images may be unavailable offline. Browser storage limits and eviction apply.

The local reading store holds only personal state: progress, favorites, bookmarks, the day a document was completed and the saved shelves. Progress is how much of the text before its vocabulary has been scrolled. The place to come back to is kept apart, as a fraction of the whole document. Opening a document starts reading. Use **Mark as completed** at the end, including for short documents. **Read again** restarts at the top. **Mark as unread** keeps favorites and bookmarks. The LifeOS backup contains this state and reader preferences. Restoring an older backup without a reading section preserves current reading data. Cached texts are excluded from backups.

There is no Supabase connection or automatic cross-device sync yet. The future adapter can use `readingRows(userId, state)` from `src/entities/reading` for per-user upserts. Use one preferences row per user and one document row per user and document ID. Require owner-only RLS before enabling sync. Keep the public catalog in Git.
