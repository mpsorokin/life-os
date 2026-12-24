import {
  DIRECTIONS,
  findProject,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';

// A card takes the colour of its project, or else of its direction.
export const cardColor = (planner: Planner, task: Task) =>
  findProject(planner, task.project)?.color ?? DIRECTIONS[task.dir].color;
