// Tags are free words. A topic is a tag in one spelling and under one name.
const SAME: Record<string, string> = {
  'artificial-intelligence': 'ai',
  'ai-agents': 'ai',
  'machine-learning': 'ai',
  'software-engineering': 'programming',
  'software-development': 'programming',
  coding: 'programming',
};

export function topicOf(tag: string): string {
  const topic = tag.trim().toLowerCase().replace(/\s+/g, '-');
  return SAME[topic] ?? topic;
}
