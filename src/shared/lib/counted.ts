// counted(1, 'task') → “1 task”, counted(3, 'task') → “3 tasks”
export const counted = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
