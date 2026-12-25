import { expect, it } from 'vitest';
import type { Skill } from '@/entities/planner/index.ts';
import { layoutTree } from './layoutTree.ts';

const skill = (id: string, ...requires: string[]): Skill => ({
  id,
  name: id,
  icon: 'star',
  note: '',
  requires,
  steps: [],
});

it('puts a parent over the middle of its children and a shared skill below both', () => {
  const { at } = layoutTree([
    skill('root'),
    skill('a', 'root'),
    skill('b', 'root'),
    skill('both', 'a', 'b'),
  ]);
  expect(at('root').x).toBe((at('a').x + at('b').x) / 2);
  expect(at('a').x).not.toBe(at('b').x);
  expect(at('both').y).toBeGreaterThan(at('b').y);
});

it('skills of one tier do not overlap', () => {
  const skills = ['a', 'b', 'c', 'd'].map((id) => skill(id));
  const { at } = layoutTree(skills);
  expect(new Set(skills.map((s) => at(s.id).x)).size).toBe(4);
});

it('survives an empty tree, a cycle and a missing requirement', () => {
  expect(layoutTree([]).width).toBeGreaterThan(0);
  const { at } = layoutTree([
    skill('x', 'y'),
    skill('y', 'x'),
    skill('z', '?'),
  ]);
  for (const id of ['x', 'y', 'z'])
    expect(Number.isFinite(at(id).x + at(id).y)).toBe(true);
});
