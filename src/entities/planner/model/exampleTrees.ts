// Деревья навыков из reference/prototype/skills.js
import type { Tree } from './types.ts';

export const EXAMPLE_TREES: Tree[] = [
  {
    id: 'frontend',
    name: 'Фронтенд',
    dir: 'front',
    skills: [
      {
        id: 'html',
        name: 'HTML и CSS',
        icon: 'code-xml',
        note: 'Основа: разметка, каскад, блочная модель.',
        requires: [],
        steps: [
          {
            id: 'html-0',
            text: 'Сверстать страницу на семантических тегах',
            done: true,
          },
          {
            id: 'html-1',
            text: 'Объяснить, как считается специфичность',
            done: true,
          },
          {
            id: 'html-2',
            text: 'Собрать сетку на Grid и ряд на Flexbox',
            done: true,
          },
        ],
      },
      {
        id: 'adaptive',
        name: 'Адаптив',
        icon: 'monitor-smartphone',
        note: 'Один интерфейс для телефона и большого экрана.',
        requires: ['html'],
        steps: [
          {
            id: 'adaptive-0',
            text: 'Сверстать макет от мобильного к десктопу',
            done: true,
          },
          {
            id: 'adaptive-1',
            text: 'Применить контейнерные запросы',
            done: true,
          },
        ],
      },
      {
        id: 'js',
        name: 'JavaScript',
        icon: 'braces',
        note: 'Язык без фреймворков.',
        requires: ['html'],
        steps: [
          {
            id: 'js-0',
            text: 'Объяснить замыкания на своём примере',
            done: true,
          },
          {
            id: 'js-1',
            text: 'Разобрать this и прототипы',
            done: true,
          },
          {
            id: 'js-2',
            text: 'Написать debounce и throttle с нуля',
            done: true,
          },
        ],
      },
      {
        id: 'a11y',
        name: 'Доступность',
        icon: 'accessibility',
        note: 'Интерфейс, которым можно пользоваться с клавиатуры и скринридером.',
        requires: ['adaptive'],
        steps: [
          {
            id: 'a11y-0',
            text: 'Пройти свой проект только с клавиатуры',
            done: false,
          },
          {
            id: 'a11y-1',
            text: 'Проверить контраст всех текстов',
            done: false,
          },
          {
            id: 'a11y-2',
            text: 'Сделать модальное окно с ловушкой фокуса',
            done: false,
          },
        ],
      },
      {
        id: 'async',
        name: 'Асинхронность',
        icon: 'timer',
        note: 'Промисы, очередь задач, отмена запросов.',
        requires: ['js'],
        steps: [
          {
            id: 'async-0',
            text: 'Предсказать порядок вывода в задаче на event loop',
            done: true,
          },
          {
            id: 'async-1',
            text: 'Написать свой Promise.all',
            done: true,
          },
        ],
      },
      {
        id: 'react',
        name: 'React',
        icon: 'atom',
        note: 'Компоненты, хуки и модель рендера.',
        requires: ['js'],
        steps: [
          {
            id: 'react-0',
            text: 'Объяснить, что вызывает повторный рендер',
            done: true,
          },
          {
            id: 'react-1',
            text: 'Написать собственный хук',
            done: true,
          },
          {
            id: 'react-2',
            text: 'Убрать лишние useEffect из старого проекта',
            done: false,
          },
          {
            id: 'react-3',
            text: 'Найти медленный компонент через Profiler',
            done: false,
          },
        ],
      },
      {
        id: 'ts',
        name: 'TypeScript',
        icon: 'type',
        note: 'Типы, которые ловят ошибки до запуска.',
        requires: ['js'],
        steps: [
          {
            id: 'ts-0',
            text: 'Типизировать пропсы и события',
            done: true,
          },
          {
            id: 'ts-1',
            text: 'Написать обобщённую функцию с ограничением',
            done: false,
          },
          {
            id: 'ts-2',
            text: 'Включить strict в рабочем проекте',
            done: false,
          },
        ],
      },
      {
        id: 'api',
        name: 'Сеть и API',
        icon: 'globe',
        note: 'Запросы, кеш, ошибки и состояния загрузки.',
        requires: ['async'],
        steps: [
          {
            id: 'api-0',
            text: 'Обработать ошибку, пустой ответ и загрузку',
            done: true,
          },
          {
            id: 'api-1',
            text: 'Отменить устаревший запрос через AbortController',
            done: false,
          },
          {
            id: 'api-2',
            text: 'Объяснить заголовки кеширования',
            done: false,
          },
        ],
      },
      {
        id: 'state',
        name: 'Состояние',
        icon: 'database',
        note: 'Где хранить данные и как не хранить лишнего.',
        requires: ['react'],
        steps: [
          {
            id: 'state-0',
            text: 'Разделить серверное и клиентское состояние',
            done: false,
          },
          {
            id: 'state-1',
            text: 'Сравнить контекст и внешний стор на одной задаче',
            done: false,
          },
        ],
      },
      {
        id: 'tests',
        name: 'Тесты',
        icon: 'flask-conical',
        note: 'Проверка поведения, а не реализации.',
        requires: ['ts', 'react'],
        steps: [
          {
            id: 'tests-0',
            text: 'Покрыть форму тестами через Testing Library',
            done: false,
          },
          {
            id: 'tests-1',
            text: 'Написать один сквозной сценарий',
            done: false,
          },
        ],
      },
      {
        id: 'next',
        name: 'Next.js',
        icon: 'server',
        note: 'Серверный рендер и маршрутизация.',
        requires: ['state', 'api'],
        steps: [
          {
            id: 'next-0',
            text: 'Объяснить границу серверных и клиентских компонентов',
            done: false,
          },
          {
            id: 'next-1',
            text: 'Выложить небольшой проект',
            done: false,
          },
        ],
      },
    ],
  },
  {
    id: 'algorithms',
    name: 'Алгоритмы',
    dir: 'alg',
    skills: [
      {
        id: 'bigo',
        name: 'Сложность',
        icon: 'gauge',
        note: 'Оценка времени и памяти.',
        requires: [],
        steps: [
          {
            id: 'bigo-0',
            text: 'Оценить сложность пяти чужих решений',
            done: true,
          },
          {
            id: 'bigo-1',
            text: 'Объяснить амортизированную оценку',
            done: true,
          },
        ],
      },
      {
        id: 'arrays',
        name: 'Массивы',
        icon: 'brackets',
        note: 'Проходы, префиксные суммы, сортировка.',
        requires: ['bigo'],
        steps: [
          {
            id: 'arrays-0',
            text: 'Решить 5 задач на проход',
            done: true,
          },
          {
            id: 'arrays-1',
            text: 'Решить 3 задачи на префиксные суммы',
            done: false,
          },
        ],
      },
      {
        id: 'recursion',
        name: 'Рекурсия',
        icon: 'repeat',
        note: 'Базовый случай, переход, стек вызовов.',
        requires: ['bigo'],
        steps: [
          {
            id: 'recursion-0',
            text: 'Нарисовать дерево вызовов для Фибоначчи',
            done: false,
          },
          {
            id: 'recursion-1',
            text: 'Переписать рекурсию через свой стек',
            done: false,
          },
        ],
      },
      {
        id: 'hash',
        name: 'Хеш-таблицы',
        icon: 'hash',
        note: 'Поиск за константу ценой памяти.',
        requires: ['arrays'],
        steps: [
          {
            id: 'hash-0',
            text: 'Решить Two Sum и группировку анаграмм',
            done: false,
          },
          {
            id: 'hash-1',
            text: 'Объяснить, что такое коллизия',
            done: false,
          },
        ],
      },
      {
        id: 'pointers',
        name: 'Два указателя',
        icon: 'move-horizontal',
        note: 'Встречные и попутные указатели.',
        requires: ['arrays'],
        steps: [
          {
            id: 'pointers-0',
            text: 'Решить 3 задачи со встречными',
            done: false,
          },
          {
            id: 'pointers-1',
            text: 'Решить 2 задачи с быстрым и медленным',
            done: false,
          },
        ],
      },
      {
        id: 'trees',
        name: 'Деревья',
        icon: 'network',
        note: 'Обходы в глубину и ширину.',
        requires: ['recursion'],
        steps: [
          {
            id: 'trees-0',
            text: 'Написать все обходы без подсказок',
            done: false,
          },
          {
            id: 'trees-1',
            text: 'Решить 5 задач на бинарные деревья',
            done: false,
          },
        ],
      },
      {
        id: 'backtrack',
        name: 'Перебор',
        icon: 'undo-2',
        note: 'Перебор с возвратом и отсечениями.',
        requires: ['recursion'],
        steps: [
          {
            id: 'backtrack-0',
            text: 'Сгенерировать подмножества и перестановки',
            done: false,
          },
          {
            id: 'backtrack-1',
            text: 'Решить задачу о ферзях',
            done: false,
          },
        ],
      },
      {
        id: 'window',
        name: 'Скользящее окно',
        icon: 'app-window',
        note: 'Подстроки и подмассивы за один проход.',
        requires: ['pointers', 'hash'],
        steps: [
          {
            id: 'window-0',
            text: 'Решить 2 задачи с фиксированным окном',
            done: false,
          },
          {
            id: 'window-1',
            text: 'Решить 3 задачи с переменным',
            done: false,
          },
        ],
      },
      {
        id: 'graphs',
        name: 'Графы',
        icon: 'waypoints',
        note: 'Обходы, компоненты, порядок зависимостей.',
        requires: ['trees'],
        steps: [
          {
            id: 'graphs-0',
            text: 'Посчитать острова двумя способами',
            done: false,
          },
          {
            id: 'graphs-1',
            text: 'Написать топологическую сортировку',
            done: false,
          },
        ],
      },
      {
        id: 'dp',
        name: 'Динамика',
        icon: 'layers',
        note: 'Перебор, который запоминает ответы.',
        requires: ['backtrack'],
        steps: [
          {
            id: 'dp-0',
            text: 'Решить лестницу и рюкзак',
            done: false,
          },
          {
            id: 'dp-1',
            text: 'Свести память с двух измерений к одному',
            done: false,
          },
        ],
      },
    ],
  },
  {
    id: 'strength',
    name: 'Сила',
    dir: 'gym',
    skills: [
      {
        id: 'base',
        name: 'Планка и вис',
        icon: 'anchor',
        note: 'Корпус и хват для всего остального.',
        requires: [],
        steps: [
          {
            id: 'base-0',
            text: 'Планка 60 секунд',
            done: true,
          },
          {
            id: 'base-1',
            text: 'Вис на турнике 45 секунд',
            done: true,
          },
        ],
      },
      {
        id: 'pullups',
        name: 'Подтягивания',
        icon: 'arrow-up-to-line',
        note: 'Полная амплитуда, без рывков.',
        requires: ['base'],
        steps: [
          {
            id: 'pullups-0',
            text: '5 чистых повторений',
            done: true,
          },
          {
            id: 'pullups-1',
            text: '10 чистых повторений',
            done: false,
          },
        ],
      },
      {
        id: 'pushups',
        name: 'Отжимания',
        icon: 'arrow-down-to-line',
        note: 'Прямой корпус, грудь до пола.',
        requires: ['base'],
        steps: [
          {
            id: 'pushups-0',
            text: '20 повторений подряд',
            done: true,
          },
          {
            id: 'pushups-1',
            text: '30 повторений подряд',
            done: true,
          },
        ],
      },
      {
        id: 'squats',
        name: 'Приседания',
        icon: 'chevrons-down',
        note: 'Глубина ниже параллели, пятки на полу.',
        requires: ['base'],
        steps: [
          {
            id: 'squats-0',
            text: '30 повторений подряд',
            done: true,
          },
          {
            id: 'squats-1',
            text: '50 повторений подряд',
            done: false,
          },
        ],
      },
      {
        id: 'weighted',
        name: 'С весом',
        icon: 'weight',
        note: 'Подтягивания с дополнительным весом.',
        requires: ['pullups'],
        steps: [
          {
            id: 'weighted-0',
            text: '5 повторений с 5 кг',
            done: false,
          },
          {
            id: 'weighted-1',
            text: '5 повторений с 15 кг',
            done: false,
          },
        ],
      },
      {
        id: 'dips',
        name: 'Брусья',
        icon: 'grip-vertical',
        note: 'Отжимания на брусьях до прямого угла в локте.',
        requires: ['pushups'],
        steps: [
          {
            id: 'dips-0',
            text: '8 повторений',
            done: true,
          },
          {
            id: 'dips-1',
            text: '15 повторений',
            done: false,
          },
        ],
      },
      {
        id: 'wall',
        name: 'Стойка у стены',
        icon: 'brick-wall',
        note: 'Стойка на руках лицом к стене.',
        requires: ['pushups'],
        steps: [
          {
            id: 'wall-0',
            text: 'Удержать 30 секунд',
            done: false,
          },
          {
            id: 'wall-1',
            text: 'Удержать 60 секунд',
            done: false,
          },
        ],
      },
      {
        id: 'pistol',
        name: 'Пистолет',
        icon: 'footprints',
        note: 'Приседание на одной ноге.',
        requires: ['squats'],
        steps: [
          {
            id: 'pistol-0',
            text: '3 повторения с опорой',
            done: false,
          },
          {
            id: 'pistol-1',
            text: '5 повторений на каждую ногу',
            done: false,
          },
        ],
      },
      {
        id: 'muscleup',
        name: 'Выход силой',
        icon: 'biceps-flexed',
        note: 'Подтягивание с переходом в упор.',
        requires: ['weighted', 'dips'],
        steps: [
          {
            id: 'muscleup-0',
            text: 'Переход с резинкой',
            done: false,
          },
          {
            id: 'muscleup-1',
            text: '1 чистое повторение',
            done: false,
          },
        ],
      },
      {
        id: 'handstand',
        name: 'Стойка на руках',
        icon: 'hand',
        note: 'Свободный баланс.',
        requires: ['wall'],
        steps: [
          {
            id: 'handstand-0',
            text: 'Удержать 5 секунд',
            done: false,
          },
          {
            id: 'handstand-1',
            text: 'Удержать 20 секунд',
            done: false,
          },
        ],
      },
    ],
  },
];
