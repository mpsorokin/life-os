import {
  levelRanges,
  noRules,
  RESTED,
  type Length,
  type Rules,
} from '@/entities/reading/index.ts';
import { category, language, topicName } from './labels.ts';

export const lengthNames: Record<Length, string> = {
  'up-to-5': 'Up to 5 min',
  'up-to-15': 'Up to 15 min',
  'over-15': 'Over 15 min',
};
export const flagNames = {
  audio: 'With a recording',
  favorites: 'Favorites',
  rested: `Completed over ${RESTED} days ago`,
} as const;

// What is chosen, each with the rules that are left without it
export function chipsOf(rules: Rules): { label: string; without: Rules }[] {
  const each = (
    key: 'language' | 'category' | 'topic' | 'status',
    name: (value: string) => string,
  ) =>
    (rules[key] as string[]).map((value) => ({
      label: name(value),
      without: {
        ...rules,
        [key]: (rules[key] as string[]).filter((item) => item !== value),
      },
    }));
  const flags = (['audio', 'favorites', 'rested'] as const)
    .filter((key) => rules[key])
    .map((key) => ({
      label: flagNames[key],
      without: { ...rules, [key]: false },
    }));
  return [
    ...each('language', language),
    ...each('category', category),
    ...levelRanges(rules.level).map(({ label, levels }) => ({
      label,
      without: {
        ...rules,
        level: rules.level.filter((level) => !levels.includes(level)),
      },
    })),
    ...each('topic', topicName),
    ...(rules.length
      ? [
          {
            label: lengthNames[rules.length],
            without: { ...rules, length: noRules.length },
          },
        ]
      : []),
    ...each('status', (status) => status),
    ...flags,
  ];
}
