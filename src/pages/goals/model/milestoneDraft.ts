import type { Draft, Milestone } from '@/entities/planner/index.ts';

export type MilestoneDraft = Draft<Milestone> & { goal: string };

export const newMilestone = (goal: string, date: string): MilestoneDraft => ({
  goal,
  title: '',
  date,
  criterion: '',
  steps: [],
});
