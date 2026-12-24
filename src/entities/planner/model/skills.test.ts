import { expect, it } from 'vitest';
import { examplePlanner } from './example.ts';
import { toggleTask } from './planner.ts';
import {
  descendantsOf,
  findSkill,
  openedBetween,
  removeSkill,
  removeTree,
  saveSkill,
  setStep,
  statusOf,
} from './skills.ts';
import type { Skill } from './types.ts';

const planner = examplePlanner('2026-12-24');
const skillsOf = (p: typeof planner, id: string) =>
  p.trees.find((t) => t.id === id)?.skills ?? [];
const skill = (id: string): Skill => {
  const found = findSkill(planner, id);
  if (!found) throw new Error(id);
  return found;
};

it('последний шаг открывает следующие навыки', () => {
  const next = toggleTask(planner, 'b');
  const skills = skillsOf(next, 'algorithms');
  expect(statusOf(skill('hash'), skillsOf(planner, 'algorithms'))).toBe(
    'locked',
  );
  expect(openedBetween(planner, next)).toEqual([
    'Хеш-таблицы',
    'Два указателя',
  ]);
  expect(skills.some((s) => statusOf(s, skills) === 'learned')).toBe(true);
});

it('шаг из дерева закрывает связанное дело', () => {
  const next = setStep(planner, 'arrays', 'arrays-1', true);
  expect(next.tasks.find((t) => t.id === 'b')?.done).toBe(true);
});

it('удалённый навык отдаёт детей своим родителям', () => {
  const skills = skillsOf(planner, 'algorithms');
  const middle = skills.find(
    (s) => s.requires.length > 0 && descendantsOf(s.id, skills).size > 0,
  );
  if (!middle) throw new Error('нет среднего навыка');
  const children = skills.filter((s) => s.requires.includes(middle.id));
  const next = skillsOf(
    removeSkill(planner, 'algorithms', middle.id),
    'algorithms',
  );
  expect(next).toHaveLength(skills.length - 1);
  for (const child of children) {
    const { requires } = next.find((s) => s.id === child.id) ?? child;
    expect(requires).not.toContain(middle.id);
    expect(requires).toEqual(expect.arrayContaining(middle.requires));
  }
});

it('дело переживает удаление шага и дерева', () => {
  const noSteps = saveSkill(planner, 'algorithms', {
    ...skill('arrays'),
    steps: [],
  });
  const noTree = removeTree(planner, 'algorithms');
  for (const next of [noSteps, noTree]) {
    expect(next.tasks).toHaveLength(planner.tasks.length);
    expect(next.tasks.find((t) => t.id === 'b')?.step).toBeUndefined();
    expect(next.tasks.find((t) => t.id === 'd')?.step?.skill).toBe('pullups');
  }
});
