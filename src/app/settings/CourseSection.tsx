import type { CourseSettings } from '@/entities/planner/index.ts';
import { Check } from '@/shared/ui/index.ts';
import type { SectionProps } from './draft.ts';

export default function CourseSection({ draft, patch }: SectionProps) {
  const { course } = draft;
  const change = (part: Partial<CourseSettings>) =>
    patch({ course: { ...course, ...part } });
  return (
    <>
      <Check checked={course.plan} onChange={(plan) => change({ plan })}>
        Show the goal and the roadmap
      </Check>
      <Check checked={course.texts} onChange={(texts) => change({ texts })}>
        Show course materials in Reading
      </Check>
      <p className="muted">
        What is hidden is not deleted: the steps you have done and your place in
        the texts are there when you show it again. Tasks already in the plan
        stay.
      </p>
    </>
  );
}
