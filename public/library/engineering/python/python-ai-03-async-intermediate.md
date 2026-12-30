---
id: python-ai-03-async-intermediate
title: '03. Async Python — Intermediate'
description: 'Занятие на 60 минут: async/await, gather, HTTPX и сравнение последовательных и конкурентных запросов.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - async
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Изучаем асинхронное программирование в Python через знакомую тебе модель JavaScript promises и async/await. Разбираем создание асинхронных функций, запуск event loop и конкурентное выполнение нескольких операций. Учимся отправлять HTTP-запросы через HTTPX, получать результаты нескольких независимых задач через `asyncio.gather` и обрабатывать возникающие исключения.

На практических примерах сравниваем последовательное и конкурентное выполнение запросов, измеряем продолжительность операций и определяем ситуации, в которых асинхронность даёт преимущество. Рассматриваем базовые причины блокировки event loop и создаём небольшой сервис параллельного получения данных о заказах из нескольких внешних источников.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–15  | Coroutines, async/await  |
| 15–25  | asyncio.run, gather      |
| 25–35  | HTTPX                    |
| 35–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Практика

Для одного заказа одновременно получить:

- Order details.
- Customer details.
- Payment status.
- Shipping status.
- Product availability.

Сравнить время последовательного и конкурентного выполнения.

## Что нужно уметь после занятия

- Создать асинхронную функцию.
- Выполнить несколько HTTP-запросов конкурентно.
- Использовать `asyncio.gather`.
- Обработать ошибку внешнего API.
- Объяснить преимущество async I/O.

## Контрольные вопросы

1. What is a coroutine?
2. What does `await` actually do?
3. How does `asyncio.gather` work?
4. What happens when you call an async function without awaiting it?
5. Why can a blocking function freeze an asynchronous application?
