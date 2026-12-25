import type { SkillStatus } from '@/entities/planner/index.ts';

export const STATUS: Record<SkillStatus, string> = {
  locked: 'waits for other skills',
  open: 'ready to start',
  started: 'in progress',
  learned: 'learned',
};
