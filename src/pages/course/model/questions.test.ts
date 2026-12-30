import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { QUESTION_TOPICS } from '@/entities/planner/index.ts';
import { QUESTIONS } from './questions.ts';

it('the questions are those of the document', () => {
  const text = readFileSync(
    'public/library/engineering/python/python-ai-intermediate-interview.md',
    'utf8',
  );
  const asked = [...text.matchAll(/^\d+\. (.+)$/gm)].map(([, question]) =>
    question?.replaceAll('`', ''),
  );
  expect(QUESTIONS).toEqual(asked);
  expect(QUESTIONS).toHaveLength(QUESTION_TOPICS.length);
});
