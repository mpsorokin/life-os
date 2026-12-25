// Skill trees everyone starts with
import type { Tree } from '../types.ts';

export const EXAMPLE_TREES: Tree[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    dir: 'front',
    skills: [
      {
        id: 'html',
        name: 'HTML and CSS',
        icon: 'code-xml',
        note: 'The basics: markup, the cascade, the box model.',
        requires: [],
        steps: [
          {
            id: 'html-0',
            text: 'Build a page with semantic tags',
            done: true,
          },
          {
            id: 'html-1',
            text: 'Explain how specificity is worked out',
            done: true,
          },
          {
            id: 'html-2',
            text: 'Build a grid with Grid and a row with Flexbox',
            done: true,
          },
        ],
      },
      {
        id: 'adaptive',
        name: 'Responsive',
        icon: 'monitor-smartphone',
        note: 'One interface for a phone and a large screen.',
        requires: ['html'],
        steps: [
          {
            id: 'adaptive-0',
            text: 'Build a layout from mobile up to desktop',
            done: true,
          },
          {
            id: 'adaptive-1',
            text: 'Use container queries',
            done: true,
          },
        ],
      },
      {
        id: 'js',
        name: 'JavaScript',
        icon: 'braces',
        note: 'The language without frameworks.',
        requires: ['html'],
        steps: [
          {
            id: 'js-0',
            text: 'Explain closures with my own example',
            done: true,
          },
          {
            id: 'js-1',
            text: 'Work through this and prototypes',
            done: true,
          },
          {
            id: 'js-2',
            text: 'Write debounce and throttle from scratch',
            done: true,
          },
        ],
      },
      {
        id: 'a11y',
        name: 'Accessibility',
        icon: 'accessibility',
        note: 'An interface that works with a keyboard and a screen reader.',
        requires: ['adaptive'],
        steps: [
          {
            id: 'a11y-0',
            text: 'Go through my project with the keyboard only',
            done: false,
          },
          {
            id: 'a11y-1',
            text: 'Check the contrast of all text',
            done: false,
          },
          {
            id: 'a11y-2',
            text: 'Build a modal with a focus trap',
            done: false,
          },
        ],
      },
      {
        id: 'async',
        name: 'Async',
        icon: 'timer',
        note: 'Promises, the task queue, cancelling requests.',
        requires: ['js'],
        steps: [
          {
            id: 'async-0',
            text: 'Predict the output order in an event loop puzzle',
            done: true,
          },
          {
            id: 'async-1',
            text: 'Write my own Promise.all',
            done: true,
          },
        ],
      },
      {
        id: 'react',
        name: 'React',
        icon: 'atom',
        note: 'Components, hooks and the rendering model.',
        requires: ['js'],
        steps: [
          {
            id: 'react-0',
            text: 'Explain what causes a re-render',
            done: true,
          },
          {
            id: 'react-1',
            text: 'Write a custom hook',
            done: true,
          },
          {
            id: 'react-2',
            text: 'Remove needless useEffect from an old project',
            done: false,
          },
          {
            id: 'react-3',
            text: 'Find a slow component with the Profiler',
            done: false,
          },
        ],
      },
      {
        id: 'ts',
        name: 'TypeScript',
        icon: 'type',
        note: 'Types that catch mistakes before the code runs.',
        requires: ['js'],
        steps: [
          {
            id: 'ts-0',
            text: 'Type props and events',
            done: true,
          },
          {
            id: 'ts-1',
            text: 'Write a generic function with a constraint',
            done: false,
          },
          {
            id: 'ts-2',
            text: 'Turn on strict in a work project',
            done: false,
          },
        ],
      },
      {
        id: 'api',
        name: 'Network and APIs',
        icon: 'globe',
        note: 'Requests, caching, errors and loading states.',
        requires: ['async'],
        steps: [
          {
            id: 'api-0',
            text: 'Handle an error, an empty response and loading',
            done: true,
          },
          {
            id: 'api-1',
            text: 'Cancel an outdated request with AbortController',
            done: false,
          },
          {
            id: 'api-2',
            text: 'Explain caching headers',
            done: false,
          },
        ],
      },
      {
        id: 'state',
        name: 'State',
        icon: 'database',
        note: 'Where to keep data and how not to keep too much.',
        requires: ['react'],
        steps: [
          {
            id: 'state-0',
            text: 'Separate server and client state',
            done: false,
          },
          {
            id: 'state-1',
            text: 'Compare context and an external store on one task',
            done: false,
          },
        ],
      },
      {
        id: 'tests',
        name: 'Testing',
        icon: 'flask-conical',
        note: 'Checking behaviour, not implementation.',
        requires: ['ts', 'react'],
        steps: [
          {
            id: 'tests-0',
            text: 'Cover a form with Testing Library tests',
            done: false,
          },
          {
            id: 'tests-1',
            text: 'Write one end-to-end scenario',
            done: false,
          },
        ],
      },
      {
        id: 'next',
        name: 'Next.js',
        icon: 'server',
        note: 'Server rendering and routing.',
        requires: ['state', 'api'],
        steps: [
          {
            id: 'next-0',
            text: 'Explain the boundary between server and client components',
            done: false,
          },
          {
            id: 'next-1',
            text: 'Deploy a small project',
            done: false,
          },
        ],
      },
    ],
  },
  {
    id: 'algorithms',
    name: 'Algorithms',
    dir: 'alg',
    skills: [
      {
        id: 'bigo',
        name: 'Complexity',
        icon: 'gauge',
        note: 'Estimating time and memory.',
        requires: [],
        steps: [
          {
            id: 'bigo-0',
            text: 'Work out the complexity of five solutions by others',
            done: true,
          },
          {
            id: 'bigo-1',
            text: 'Explain amortised analysis',
            done: true,
          },
        ],
      },
      {
        id: 'arrays',
        name: 'Arrays',
        icon: 'brackets',
        note: 'Traversals, prefix sums, sorting.',
        requires: ['bigo'],
        steps: [
          {
            id: 'arrays-0',
            text: 'Solve 5 traversal problems',
            done: true,
          },
          {
            id: 'arrays-1',
            text: 'Solve 3 prefix sum problems',
            done: false,
          },
        ],
      },
      {
        id: 'recursion',
        name: 'Recursion',
        icon: 'repeat',
        note: 'Base case, recursive step, call stack.',
        requires: ['bigo'],
        steps: [
          {
            id: 'recursion-0',
            text: 'Draw the call tree for Fibonacci',
            done: false,
          },
          {
            id: 'recursion-1',
            text: 'Rewrite recursion with my own stack',
            done: false,
          },
        ],
      },
      {
        id: 'hash',
        name: 'Hash tables',
        icon: 'hash',
        note: 'Constant-time lookup at the cost of memory.',
        requires: ['arrays'],
        steps: [
          {
            id: 'hash-0',
            text: 'Solve Two Sum and Group Anagrams',
            done: false,
          },
          {
            id: 'hash-1',
            text: 'Explain what a collision is',
            done: false,
          },
        ],
      },
      {
        id: 'pointers',
        name: 'Two pointers',
        icon: 'move-horizontal',
        note: 'Pointers moving towards each other or together.',
        requires: ['arrays'],
        steps: [
          {
            id: 'pointers-0',
            text: 'Solve 3 problems with opposite pointers',
            done: false,
          },
          {
            id: 'pointers-1',
            text: 'Solve 2 problems with fast and slow pointers',
            done: false,
          },
        ],
      },
      {
        id: 'trees',
        name: 'Trees',
        icon: 'network',
        note: 'Depth-first and breadth-first traversal.',
        requires: ['recursion'],
        steps: [
          {
            id: 'trees-0',
            text: 'Write all traversals without hints',
            done: false,
          },
          {
            id: 'trees-1',
            text: 'Solve 5 binary tree problems',
            done: false,
          },
        ],
      },
      {
        id: 'backtrack',
        name: 'Backtracking',
        icon: 'undo-2',
        note: 'Exhaustive search with pruning.',
        requires: ['recursion'],
        steps: [
          {
            id: 'backtrack-0',
            text: 'Generate subsets and permutations',
            done: false,
          },
          {
            id: 'backtrack-1',
            text: 'Solve the N-Queens problem',
            done: false,
          },
        ],
      },
      {
        id: 'window',
        name: 'Sliding window',
        icon: 'app-window',
        note: 'Substrings and subarrays in one pass.',
        requires: ['pointers', 'hash'],
        steps: [
          {
            id: 'window-0',
            text: 'Solve 2 problems with a fixed window',
            done: false,
          },
          {
            id: 'window-1',
            text: 'Solve 3 problems with a variable window',
            done: false,
          },
        ],
      },
      {
        id: 'graphs',
        name: 'Graphs',
        icon: 'waypoints',
        note: 'Traversals, components, dependency order.',
        requires: ['trees'],
        steps: [
          {
            id: 'graphs-0',
            text: 'Count islands in two ways',
            done: false,
          },
          {
            id: 'graphs-1',
            text: 'Write a topological sort',
            done: false,
          },
        ],
      },
      {
        id: 'dp',
        name: 'Dynamic programming',
        icon: 'layers',
        note: 'Search that remembers its answers.',
        requires: ['backtrack'],
        steps: [
          {
            id: 'dp-0',
            text: 'Solve Climbing Stairs and Knapsack',
            done: false,
          },
          {
            id: 'dp-1',
            text: 'Reduce memory from two dimensions to one',
            done: false,
          },
        ],
      },
    ],
  },
  {
    id: 'strength',
    name: 'Strength',
    dir: 'gym',
    skills: [
      {
        id: 'base',
        name: 'Plank and hang',
        icon: 'anchor',
        note: 'Core and grip for everything else.',
        requires: [],
        steps: [
          {
            id: 'base-0',
            text: '60-second plank',
            done: true,
          },
          {
            id: 'base-1',
            text: '45-second bar hang',
            done: true,
          },
        ],
      },
      {
        id: 'pullups',
        name: 'Pull-ups',
        icon: 'arrow-up-to-line',
        note: 'Full range, no kipping.',
        requires: ['base'],
        steps: [
          {
            id: 'pullups-0',
            text: '5 clean reps',
            done: true,
          },
          {
            id: 'pullups-1',
            text: '10 clean reps',
            done: false,
          },
        ],
      },
      {
        id: 'pushups',
        name: 'Push-ups',
        icon: 'arrow-down-to-line',
        note: 'Straight body, chest to the floor.',
        requires: ['base'],
        steps: [
          {
            id: 'pushups-0',
            text: '20 reps in a row',
            done: true,
          },
          {
            id: 'pushups-1',
            text: '30 reps in a row',
            done: true,
          },
        ],
      },
      {
        id: 'squats',
        name: 'Squats',
        icon: 'chevrons-down',
        note: 'Below parallel, heels on the floor.',
        requires: ['base'],
        steps: [
          {
            id: 'squats-0',
            text: '30 reps in a row',
            done: true,
          },
          {
            id: 'squats-1',
            text: '50 reps in a row',
            done: false,
          },
        ],
      },
      {
        id: 'weighted',
        name: 'Weighted pull-ups',
        icon: 'weight',
        note: 'Pull-ups with added weight.',
        requires: ['pullups'],
        steps: [
          {
            id: 'weighted-0',
            text: '5 reps with 5 kg',
            done: false,
          },
          {
            id: 'weighted-1',
            text: '5 reps with 15 kg',
            done: false,
          },
        ],
      },
      {
        id: 'dips',
        name: 'Dips',
        icon: 'grip-vertical',
        note: 'Parallel bar dips down to a right angle at the elbow.',
        requires: ['pushups'],
        steps: [
          {
            id: 'dips-0',
            text: '8 reps',
            done: true,
          },
          {
            id: 'dips-1',
            text: '15 reps',
            done: false,
          },
        ],
      },
      {
        id: 'wall',
        name: 'Wall handstand',
        icon: 'brick-wall',
        note: 'A handstand facing the wall.',
        requires: ['pushups'],
        steps: [
          {
            id: 'wall-0',
            text: 'Hold for 30 seconds',
            done: false,
          },
          {
            id: 'wall-1',
            text: 'Hold for 60 seconds',
            done: false,
          },
        ],
      },
      {
        id: 'pistol',
        name: 'Pistol squat',
        icon: 'footprints',
        note: 'A one-legged squat.',
        requires: ['squats'],
        steps: [
          {
            id: 'pistol-0',
            text: '3 reps with support',
            done: false,
          },
          {
            id: 'pistol-1',
            text: '5 reps on each leg',
            done: false,
          },
        ],
      },
      {
        id: 'muscleup',
        name: 'Muscle-up',
        icon: 'biceps-flexed',
        note: 'A pull-up that turns into a dip.',
        requires: ['weighted', 'dips'],
        steps: [
          {
            id: 'muscleup-0',
            text: 'The transition with a band',
            done: false,
          },
          {
            id: 'muscleup-1',
            text: '1 clean rep',
            done: false,
          },
        ],
      },
      {
        id: 'handstand',
        name: 'Handstand',
        icon: 'hand',
        note: 'Balance without support.',
        requires: ['wall'],
        steps: [
          {
            id: 'handstand-0',
            text: 'Hold for 5 seconds',
            done: false,
          },
          {
            id: 'handstand-1',
            text: 'Hold for 20 seconds',
            done: false,
          },
        ],
      },
    ],
  },
];
