import type { Planner, Review } from '@/entities/planner/index.ts';

// What every step of a review works with
export interface StepProps {
  planner: Planner;
  after: Planner; // the plan as it will be after the review
  review: Review;
  next: string; // Monday of the week that is planned
  today: string;
  now: Date;
}
