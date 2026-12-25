// Before 0.7 the app was in Russian, and its built-in texts were stored with the
// user's data: the habits, the skill trees and the example. They are translated on
// reading, but only where the text is still exactly the built-in one.
import { isExampleId } from './example.ts';
import { EXAMPLE_TREES } from './exampleTrees.ts';
import type { InvoiceLine, Planner } from './types.ts';

const HABITS = ['gym', 'task', 'water', 'read', 'sleep'];
const EXERCISES = ['Подтягивания', 'Брусья', 'Отжимания', 'Приседания'];
const UNITS: Record<string, InvoiceLine['unit']> = { ч: 'h', шт: 'pcs' };

const BUILT_IN = new Set(
  EXAMPLE_TREES.flatMap((tree) => [
    tree.id,
    ...tree.skills.flatMap(({ id, steps }) => [id, ...steps.map((s) => s.id)]),
  ]),
);

const english = (text: string) => ENGLISH.get(text) ?? text;

export const inEnglish = (planner: Planner): Planner => ({
  ...planner,
  // A task made from a skill or goal step has the text of the step.
  tasks: planner.tasks.map((task) =>
    isExampleId(task.id) || task.step || task.goal
      ? { ...task, title: english(task.title) }
      : task,
  ),
  repeats: planner.repeats.map((repeat) =>
    isExampleId(repeat.id)
      ? {
          ...repeat,
          task: { ...repeat.task, title: english(repeat.task.title) },
        }
      : repeat,
  ),
  habits: planner.habits.map((habit) =>
    HABITS.includes(habit.id)
      ? {
          ...habit,
          name: english(habit.name),
          unit: habit.unit && english(habit.unit),
        }
      : habit,
  ),
  // The default name and the exercises that close skill steps are the same in
  // the user's own workouts.
  workouts: planner.workouts.map((workout) => ({
    ...workout,
    name:
      isExampleId(workout.id) || workout.name === 'Тренировка'
        ? english(workout.name)
        : workout.name,
    items: workout.items.map((item) =>
      EXERCISES.includes(item.exercise)
        ? { ...item, exercise: english(item.exercise) }
        : item,
    ),
  })),
  trees: planner.trees.map((tree) => ({
    ...tree,
    name: BUILT_IN.has(tree.id) ? english(tree.name) : tree.name,
    skills: tree.skills.map((skill) =>
      BUILT_IN.has(skill.id)
        ? {
            ...skill,
            name: english(skill.name),
            note: english(skill.note),
            steps: skill.steps.map((step) =>
              BUILT_IN.has(step.id)
                ? { ...step, text: english(step.text) }
                : step,
            ),
          }
        : skill,
    ),
  })),
  goals: planner.goals.map((goal) =>
    isExampleId(goal.id)
      ? {
          ...goal,
          title: english(goal.title),
          why: english(goal.why),
          steps: goal.steps.map((s) => ({ ...s, text: english(s.text) })),
        }
      : goal,
  ),
  projects: planner.projects.map((project) => ({
    ...project,
    ...(isExampleId(project.id) && {
      name: english(project.name),
      client: english(project.client),
    }),
    ...(project.columns && {
      columns: project.columns.map((column) =>
        ['todo', 'doing', 'done'].includes(column.id)
          ? { ...column, name: english(column.name) }
          : column,
      ),
    }),
  })),
  time: planner.time.map((entry) =>
    isExampleId(entry.id) ? { ...entry, note: english(entry.note) } : entry,
  ),
  invoices: planner.invoices.map((invoice) => {
    const say = isExampleId(invoice.id) ? english : (text: string) => text;
    return {
      ...invoice,
      from: say(invoice.from),
      to: say(invoice.to),
      note: say(invoice.note),
      lines: invoice.lines.map((line) => ({
        ...line,
        title: say(line.title),
        unit: UNITS[line.unit] ?? line.unit,
      })),
    };
  }),
});

const ENGLISH = new Map(
  Object.entries({
    Фронтенд: 'Frontend',
    'HTML и CSS': 'HTML and CSS',
    'Основа: разметка, каскад, блочная модель.':
      'The basics: markup, the cascade, the box model.',
    'Сверстать страницу на семантических тегах':
      'Build a page with semantic tags',
    'Объяснить, как считается специфичность':
      'Explain how specificity is worked out',
    'Собрать сетку на Grid и ряд на Flexbox':
      'Build a grid with Grid and a row with Flexbox',
    Адаптив: 'Responsive',
    'Один интерфейс для телефона и большого экрана.':
      'One interface for a phone and a large screen.',
    'Сверстать макет от мобильного к десктопу':
      'Build a layout from mobile up to desktop',
    'Применить контейнерные запросы': 'Use container queries',
    'Язык без фреймворков.': 'The language without frameworks.',
    'Объяснить замыкания на своём примере':
      'Explain closures with my own example',
    'Разобрать this и прототипы': 'Work through this and prototypes',
    'Написать debounce и throttle с нуля':
      'Write debounce and throttle from scratch',
    Доступность: 'Accessibility',
    'Интерфейс, которым можно пользоваться с клавиатуры и скринридером.':
      'An interface that works with a keyboard and a screen reader.',
    'Пройти свой проект только с клавиатуры':
      'Go through my project with the keyboard only',
    'Проверить контраст всех текстов': 'Check the contrast of all text',
    'Сделать модальное окно с ловушкой фокуса':
      'Build a modal with a focus trap',
    Асинхронность: 'Async',
    'Промисы, очередь задач, отмена запросов.':
      'Promises, the task queue, cancelling requests.',
    'Предсказать порядок вывода в задаче на event loop':
      'Predict the output order in an event loop puzzle',
    'Написать свой Promise.all': 'Write my own Promise.all',
    'Компоненты, хуки и модель рендера.':
      'Components, hooks and the rendering model.',
    'Объяснить, что вызывает повторный рендер':
      'Explain what causes a re-render',
    'Написать собственный хук': 'Write a custom hook',
    'Убрать лишние useEffect из старого проекта':
      'Remove needless useEffect from an old project',
    'Найти медленный компонент через Profiler':
      'Find a slow component with the Profiler',
    'Типы, которые ловят ошибки до запуска.':
      'Types that catch mistakes before the code runs.',
    'Типизировать пропсы и события': 'Type props and events',
    'Написать обобщённую функцию с ограничением':
      'Write a generic function with a constraint',
    'Включить strict в рабочем проекте': 'Turn on strict in a work project',
    'Сеть и API': 'Network and APIs',
    'Запросы, кеш, ошибки и состояния загрузки.':
      'Requests, caching, errors and loading states.',
    'Обработать ошибку, пустой ответ и загрузку':
      'Handle an error, an empty response and loading',
    'Отменить устаревший запрос через AbortController':
      'Cancel an outdated request with AbortController',
    'Объяснить заголовки кеширования': 'Explain caching headers',
    Состояние: 'State',
    'Где хранить данные и как не хранить лишнего.':
      'Where to keep data and how not to keep too much.',
    'Разделить серверное и клиентское состояние':
      'Separate server and client state',
    'Сравнить контекст и внешний стор на одной задаче':
      'Compare context and an external store on one task',
    Тесты: 'Testing',
    'Проверка поведения, а не реализации.':
      'Checking behaviour, not implementation.',
    'Покрыть форму тестами через Testing Library':
      'Cover a form with Testing Library tests',
    'Написать один сквозной сценарий': 'Write one end-to-end scenario',
    'Серверный рендер и маршрутизация.': 'Server rendering and routing.',
    'Объяснить границу серверных и клиентских компонентов':
      'Explain the boundary between server and client components',
    'Выложить небольшой проект': 'Deploy a small project',
    Алгоритмы: 'Algorithms',
    Сложность: 'Complexity',
    'Оценка времени и памяти.': 'Estimating time and memory.',
    'Оценить сложность пяти чужих решений':
      'Work out the complexity of five solutions by others',
    'Объяснить амортизированную оценку': 'Explain amortised analysis',
    Массивы: 'Arrays',
    'Проходы, префиксные суммы, сортировка.':
      'Traversals, prefix sums, sorting.',
    'Решить 5 задач на проход': 'Solve 5 traversal problems',
    'Решить 3 задачи на префиксные суммы': 'Solve 3 prefix sum problems',
    Рекурсия: 'Recursion',
    'Базовый случай, переход, стек вызовов.':
      'Base case, recursive step, call stack.',
    'Нарисовать дерево вызовов для Фибоначчи':
      'Draw the call tree for Fibonacci',
    'Переписать рекурсию через свой стек':
      'Rewrite recursion with my own stack',
    'Хеш-таблицы': 'Hash tables',
    'Поиск за константу ценой памяти.':
      'Constant-time lookup at the cost of memory.',
    'Решить Two Sum и группировку анаграмм': 'Solve Two Sum and Group Anagrams',
    'Объяснить, что такое коллизия': 'Explain what a collision is',
    'Два указателя': 'Two pointers',
    'Встречные и попутные указатели.':
      'Pointers moving towards each other or together.',
    'Решить 3 задачи со встречными': 'Solve 3 problems with opposite pointers',
    'Решить 2 задачи с быстрым и медленным':
      'Solve 2 problems with fast and slow pointers',
    Деревья: 'Trees',
    'Обходы в глубину и ширину.': 'Depth-first and breadth-first traversal.',
    'Написать все обходы без подсказок': 'Write all traversals without hints',
    'Решить 5 задач на бинарные деревья': 'Solve 5 binary tree problems',
    Перебор: 'Backtracking',
    'Перебор с возвратом и отсечениями.': 'Exhaustive search with pruning.',
    'Сгенерировать подмножества и перестановки':
      'Generate subsets and permutations',
    'Решить задачу о ферзях': 'Solve the N-Queens problem',
    'Скользящее окно': 'Sliding window',
    'Подстроки и подмассивы за один проход.':
      'Substrings and subarrays in one pass.',
    'Решить 2 задачи с фиксированным окном':
      'Solve 2 problems with a fixed window',
    'Решить 3 задачи с переменным': 'Solve 3 problems with a variable window',
    Графы: 'Graphs',
    'Обходы, компоненты, порядок зависимостей.':
      'Traversals, components, dependency order.',
    'Посчитать острова двумя способами': 'Count islands in two ways',
    'Написать топологическую сортировку': 'Write a topological sort',
    Динамика: 'Dynamic programming',
    'Перебор, который запоминает ответы.': 'Search that remembers its answers.',
    'Решить лестницу и рюкзак': 'Solve Climbing Stairs and Knapsack',
    'Свести память с двух измерений к одному':
      'Reduce memory from two dimensions to one',
    Сила: 'Strength',
    'Планка и вис': 'Plank and hang',
    'Корпус и хват для всего остального.': 'Core and grip for everything else.',
    'Планка 60 секунд': '60-second plank',
    'Вис на турнике 45 секунд': '45-second bar hang',
    Подтягивания: 'Pull-ups',
    'Полная амплитуда, без рывков.': 'Full range, no kipping.',
    '5 чистых повторений': '5 clean reps',
    '10 чистых повторений': '10 clean reps',
    Отжимания: 'Push-ups',
    'Прямой корпус, грудь до пола.': 'Straight body, chest to the floor.',
    '20 повторений подряд': '20 reps in a row',
    '30 повторений подряд': '30 reps in a row',
    Приседания: 'Squats',
    'Глубина ниже параллели, пятки на полу.':
      'Below parallel, heels on the floor.',
    '50 повторений подряд': '50 reps in a row',
    'С весом': 'Weighted pull-ups',
    'Подтягивания с дополнительным весом.': 'Pull-ups with added weight.',
    '5 повторений с 5 кг': '5 reps with 5 kg',
    '5 повторений с 15 кг': '5 reps with 15 kg',
    Брусья: 'Dips',
    'Отжимания на брусьях до прямого угла в локте.':
      'Parallel bar dips down to a right angle at the elbow.',
    '8 повторений': '8 reps',
    '15 повторений': '15 reps',
    'Стойка у стены': 'Wall handstand',
    'Стойка на руках лицом к стене.': 'A handstand facing the wall.',
    'Удержать 30 секунд': 'Hold for 30 seconds',
    'Удержать 60 секунд': 'Hold for 60 seconds',
    Пистолет: 'Pistol squat',
    'Приседание на одной ноге.': 'A one-legged squat.',
    '3 повторения с опорой': '3 reps with support',
    '5 повторений на каждую ногу': '5 reps on each leg',
    'Выход силой': 'Muscle-up',
    'Подтягивание с переходом в упор.': 'A pull-up that turns into a dip.',
    'Переход с резинкой': 'The transition with a band',
    '1 чистое повторение': '1 clean rep',
    'Стойка на руках': 'Handstand',
    'Свободный баланс.': 'Balance without support.',
    'Удержать 5 секунд': 'Hold for 5 seconds',
    'Удержать 20 секунд': 'Hold for 20 seconds',
    Зал: 'Gym',
    'Решить задачу': 'Solve a problem',
    Вода: 'Water',
    стаканов: 'glasses',
    'Чтение 20 минут': 'Read for 20 minutes',
    'Лечь до 23:30': 'In bed by 23:30',
    'Повторить замыкания и this': 'Review closures and this',
    'Тренировка: верх тела': 'Workout: upper body',
    'Забрать посылку': 'Pick up a parcel',
    'Созвон с рекрутером': 'Call with a recruiter',
    Тренировка: 'Workout',
    'Пройти проект только с клавиатуры':
      'Go through the project with the keyboard only',
    'Ответить на письма': 'Reply to emails',
    'Составить план на неделю': 'Make a plan for the week',
    'Обновить резюме': 'Update my CV',
    'Записаться к стоматологу': 'Book a dentist appointment',
    'Сверстать страницу меню': 'Build the menu page',
    'Форма заказа столика': 'Table booking form',
    'Подготовить вопросы к собеседованию': 'Prepare interview questions',
    'Созвон с заказчиком': 'Client call',
    'Сайт кофейни': 'Café website',
    'Кофейня «Утро»': 'Morning Café',
    'Свой планер': 'My planner',
    'Макет главной': 'Home page mockup',
    'Вёрстка главной': 'Home page build',
    'Страница меню': 'Menu page',
    'Перетаскивание дел': 'Dragging tasks',
    'Созвон и правки': 'Call and fixes',
    'Имя Фамилия\nРеквизиты для оплаты': 'First Last\nPayment details',
    'Спасибо за работу!': 'Thank you for your business!',
    'Работа фронтендером': 'A frontend job',
    'Делать то, что нравится': 'Do what I enjoy',
    'Пройти пять собеседований': 'Go through five interviews',
    'Получить предложение': 'Get an offer',
    'Пробежать 10 км': 'Run 10 km',
    'Чувствовать себя сильным': 'Feel strong',
    'Бегать три раза в неделю': 'Run three times a week',
    'Записаться на забег': 'Sign up for a race',
    Забег: 'The race',
    'Прочитать 24 книги': 'Read 24 books',
    'По две в месяц': 'Two a month',
    'Составить список': 'Make a list',
    'Дочитать шестую': 'Finish the sixth',
    'Дочитать двенадцатую': 'Finish the twelfth',
    'Верх тела': 'Upper body',
    Сделать: 'To do',
    'В работе': 'In progress',
    Готово: 'Done',
  }),
);
