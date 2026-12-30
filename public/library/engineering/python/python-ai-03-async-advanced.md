---
id: python-ai-03-async-advanced
title: '03. Async Python — Advanced'
description: 'Занятие на 90 минут: event loop, TaskGroup, cancellation, backpressure и обработка 100 000 документов.'
language: ru
category: engineering
level: Advanced
tags:
  - python
  - async
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Возвращаемся к конкурентному программированию после создания полноценного AI-прототипа. Изучаем внутреннюю организацию event loop, жизненный цикл задач, cooperative scheduling и механизмы распространения исключений. Сравниваем `asyncio.gather` и `TaskGroup` при частичных отказах, рассматриваем cancellation, timeout scopes и освобождение ресурсов.

Разбираем особенности GIL, применение thread pools и process pools для различных типов нагрузки. Учимся ограничивать число одновременных операций через semaphore, создавать bounded queues и реализовывать backpressure. На примере массовой генерации embeddings исследуем потребление памяти, производительность, ограничения внешнего API и корректное завершение приложения во время обработки большого количества документов.

## Распределение времени

| Минуты | Тема                            |
| ------ | ------------------------------- |
| 00–10  | Восстановление Intermediate     |
| 10–25  | Event loop internals, GIL       |
| 25–40  | TaskGroup, cancellation         |
| 40–50  | Semaphore, queues, backpressure |
| 50–80  | Самостоятельная практика        |
| 80–90  | Interview questions             |

## Практика

Реализовать обработку 100 000 документов через тестовый embedding provider.

Ограничения:

- Максимум 20 конкурентных операций.
- Ограниченная очередь.
- Timeout 5 секунд.
- Не более трёх повторных попыток.
- Возможность отмены.
- Сохранение прогресса.
- Продолжение после перезапуска.
- Ограниченное потребление оперативной памяти.

## Что нужно уметь после занятия

- Объяснять внутреннюю работу event loop.
- Выбирать между TaskGroup и gather.
- Управлять cancellation.
- Реализовывать bounded concurrency.
- Применять backpressure.
- Обрабатывать частичные отказы.
- Оптимизировать потребление памяти.
- Диагностировать зависшие задачи.

## Контрольные вопросы

1. How does cooperative scheduling work?
2. How is cancellation propagated through a TaskGroup?
3. What is structured concurrency?
4. Why can creating 100,000 tasks be problematic?
5. How would you implement backpressure?
6. When would you use a process pool?
7. How does the GIL affect CPU-bound workloads?
8. How would you prevent resource leaks during cancellation?
9. How would you diagnose event loop starvation?
10. How would you design a resumable asynchronous processing pipeline?
