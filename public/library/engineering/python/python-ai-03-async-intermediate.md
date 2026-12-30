---
id: python-ai-03-async-intermediate
title: '03. Async Python — Intermediate'
description: 'Как собрать данные о заказе через HTTPX, сравнить время двух способов запуска и сохранить ответы при отказе одного источника.'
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

В очереди из занятия 02 к заказу 41 относятся два обращения. В T1 клиент спрашивает, где чек, а в T6 просит прислать его ещё раз. Оператор открывает группу и ждёт, пока AI Customer Support Assistant v1 соберёт данные для ответа. Сведения об оплате уже доступны, но служба доставки отвечает с задержкой. Должен ли оператор ждать доставку, прежде чем приложение вообще начнёт проверять платёж?

Соберём одну карточку на всю группу. Сначала выясним, в какой момент Python начинает выполнять запрос. Затем измерим, сколько времени тратится на ожидание двух независимых ответов. Наконец, воспроизведём сбой одного источника. У оператора должны остаться проверенные сведения об оплате и явная отметка о том, что выяснить не удалось.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–12  | Coroutines, async/await  |
| 12–18  | asyncio.run              |
| 18–27  | gather и tasks           |
| 27–33  | Блокировка event loop    |
| 33–39  | HTTPX                    |
| 39–45  | Ошибка одного источника  |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Как получить номер заказа у экземпляра `Ticket` из занятия 02?
2. Почему T1 и T6 попали в одну группу, а T3 в неё не попало?
3. Когда JavaScript выполнит первую строку тела `async function`?
4. В каком порядке `Promise.all` вернёт значения, если второй запрос завершится первым?

## Coroutines и первый вызов

В JavaScript вызов `async function` сразу начинает выполнять тело. До первого `await` код идёт синхронно, а вызывающая сторона получает promise. Представь, что первой строкой ты пишешь в журнал номер заказа. Если вызвать функцию и сохранить promise в переменную, запись уже появится к моменту следующей инструкции вызывающего кода.

В Python функцию-корутину объявляют через `async def`. При вызове она создаёт объект coroutine. Он описывает одно выполнение функции с переданными аргументами. Даже первая строка тела ещё не выполнилась. Чтобы начать работу, можно дождаться корутины через `await` внутри другой корутины или передать её для запуска в `asyncio`.

Сохраняй каждый пример отдельно в `demo.py` и запускай из каталога `support-assistant` командой `uv run python demo.py`. Строка с `asyncio.run` запускает главную корутину программы. До запуска предскажи порядок первых двух строк вывода.

```python
import asyncio

async def receipt(order_id: int) -> str:
    print("reading", order_id)
    return "ready"

async def main() -> None:
    pending = receipt(41)
    print("created")
    state = await pending
    print(state)

asyncio.run(main())
```

```text
created
reading 41
ready
```

Аннотация `-> str` описывает значение, которое получишь после успешного ожидания. В TypeScript в сигнатуре такой функции ты бы написал `Promise<string>`. В Python строковые методы доступны у `state`. Переменная `pending` ещё хранит объект корутины. Если внутри `receipt` возникнет исключение, оно дойдёт до вызывающего кода в точке `await`.

**Типичная ошибка.** В цикле вызвать `receipt(41)` и отбросить результат в расчёте на фоновую работу. Записи в журнале не будет. Когда Python освободит объект, он обычно выдаст `RuntimeWarning` о корутине, которую никто не ожидал. Поставь проверку прямо перед первым действием внутри функции, чтобы отличить создание объекта от начала работы.

### Конкурентность и параллельность

Concurrency означает, что несколько дел продвигаются в один период времени. Parallelism означает, что они выполняются буквально одновременно на разных ядрах. Официант обслуживает пять столов конкурентно: пока кухня готовит, он принимает следующий заказ. Пять официантов работают параллельно.

`asyncio` даёт конкурентность в одном потоке. Она полезна, когда программа в основном ждёт: сеть, базу, ответ модели. Для вычислений она не поможет, ждать там нечего.

| Нагрузка                     | Пример                | Подход             |
| ---------------------------- | --------------------- | ------------------ |
| I/O-bound, есть async-клиент | HTTP, база, LLM API   | `asyncio`          |
| I/O-bound, клиент синхронный | старая библиотека     | потоки             |
| CPU-bound                    | разбор больших файлов | отдельные процессы |

В обычной сборке CPython есть GIL, глобальная блокировка интерпретатора: в каждый момент байт-код Python выполняет один поток. Поэтому потоки не ускоряют расчёты на чистом Python. Во время ожидания сети GIL освобождается, и для I/O потоки работают. Подробности будут на Advanced.

### На собеседовании: корутины

**What is a coroutine?**

> An object created by calling an async function. It represents work that can be paused and resumed. Calling the function does not start it. It runs when I await it or wrap it in a task.

**What happens when you call an async function without awaiting it?**

> Nothing inside the function runs. I get a coroutine object, and Python later warns that it was never awaited. In JavaScript the body would start immediately, which is a common source of confusion for people who switch.

Сравнение с JavaScript здесь твоё преимущество. Кандидаты без этого опыта обычно не могут объяснить, почему код «ничего не сделал».

**What is the difference between concurrency and parallelism?**

> Concurrency is about managing many tasks in overlapping periods. Parallelism is about executing them at the same moment on several cores. asyncio gives concurrency in a single thread.

**What is the GIL?**

> A lock in the standard CPython build that lets only one thread run Python bytecode at a time. It limits CPU-bound threads, but not I/O, because the lock is released while waiting. For heavy computation I use processes or libraries that release the lock.

Начиная с Python 3.13 существует отдельная сборка без GIL. Упомяни её одной фразой и не строй на ней ответ.

**When would you use threads, processes or asyncio?**

> asyncio for many I/O operations with async libraries. Threads for blocking I/O when no async client exists. Processes for CPU-bound work, because each process has its own interpreter. I measure first, since every option adds complexity.

Попроси уточнить нагрузку, прежде чем отвечать. Вопрос «что лучше» без описания задачи проверяет именно это.

## asyncio.run и ожидание результата

У обычного скрипта есть синхронная точка входа. Функция `asyncio.run(main())` создаёт event loop, выполняет главную корутину до завершения, возвращает её результат и закрывает цикл. Event loop даёт готовым операциям возможность продолжить работу, пока другие ждут. В небольшом скрипте достаточно одного вызова `run` для всей партии заказов.

Выражение `await` означает, что следующая инструкция текущей корутины зависит от результата. Если операция ещё не готова и приостанавливается, управление может перейти к другой работе. Если результат доступен сразу, обязательного переключения нет. Само наличие двух строк с `await` ещё ничего не говорит о том, пересекаются ли интервалы ожидания.

```python
import asyncio

async def label() -> str:
    await asyncio.sleep(0.01)
    return "receipt"

async def main() -> list[str]:
    first = await label()
    second = await label()
    return [first, second]

print(asyncio.run(main()))
```

```text
['receipt', 'receipt']
```

Здесь `asyncio.sleep` имитирует ожидание данных в течение одной сотой секунды. Во время первой паузы вторую корутину ещё даже не создали. Такой порядок нужен, если первый ответ содержит идентификатор, без которого невозможно построить следующий запрос. Например, для скачивания чека сначала может понадобиться узнать адрес файла.

**Типичная ошибка.** Внутри `main` вызвать `asyncio.run(label())`. В том же потоке уже работает event loop, и Python вызовет `RuntimeError`. Внутри асинхронного обработчика используй `await label()`. Это пригодится в FastAPI, где запуском приложения занимается сервер.

### Что делает event loop

Event loop хранит список готовых к продолжению задач. Он берёт одну, выполняет её до ближайшей настоящей паузы и переходит к следующей. Когда операционная система сообщает, что данные из сети пришли, соответствующая задача снова становится готовой.

Переключение возможно только в точках, где корутина действительно приостановилась. Это называют cooperative scheduling: задачи уступают управление добровольно. Между двумя `await` никто не вмешается, поэтому простое изменение переменной внутри одного потока безопасно. Но если прочитать значение, сделать `await` и записать результат, другая задача могла изменить его за время ожидания.

```python
import asyncio

balance = 100

async def spend(amount: int) -> None:
    global balance
    current = balance
    await asyncio.sleep(0.01)
    balance = current - amount

async def main() -> None:
    await asyncio.gather(spend(60), spend(30))
    print(balance)

asyncio.run(main())
```

```text
70
```

Правильный остаток равен 10. Обе корутины прочитали 100 до паузы, и последняя запись затёрла предыдущую. Это race condition, хотя поток один. Помогает `asyncio.Lock` или расчёт без паузы между чтением и записью. Для данных в базе нужна атомарная команда, она появится в занятии 07.

### На собеседовании: event loop

**What does await actually do?**

> It waits for the result of an awaitable. If the result is not ready, the current coroutine is suspended and the event loop can run other tasks. If it is ready, execution may continue without switching.

Слабый ответ: «await запускает функцию в фоне». Наоборот, следующая строка не выполнится, пока нет результата.

**How does async/await work?**

> An event loop runs tasks in one thread. A task runs until it reaches an await that has to wait. Then it gives control back, and the loop runs another ready task. When the I/O completes, the first task continues from the same place.

**Can you have a race condition in asyncio?**

> Yes. There is no preemption between awaits, but state can change while a coroutine is suspended. If I read a value, await something and then write it back, I may lose an update.

## asyncio.gather и время ответа

Пусть для подготовки ответа нужны язык интерфейса и шаблон сообщения. Оба ключа известны заранее. В этом случае можно передать две корутины в `asyncio.gather`. Он запланирует их конкурентное выполнение. При успехе `await` вернёт список значений в порядке аргументов, как у `Promise.all`. Даже если шаблон загрузится первым, его позиция останется второй.

Для измерений возьмём `perf_counter` из модуля `time`. Его начальная точка произвольна. Вычитай показание перед операцией из показания после неё, чтобы получить длительность в секундах. Сравним два способа запуска на одинаковых задержках.

```python
import asyncio
from time import perf_counter

async def read(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return name

async def main() -> None:
    start = perf_counter()
    values = [await read("en", 0.3), await read("short", 0.2)]
    print(values, round(perf_counter() - start, 1))

    start = perf_counter()
    calls = [read("en", 0.3), read("short", 0.2)]
    values = await asyncio.gather(*calls)
    print(values, round(perf_counter() - start, 1))

asyncio.run(main())
```

```text
['en', 'short'] 0.5
['en', 'short'] 0.3
```

Звёздочка в `gather(*calls)` распаковывает элементы списка в отдельные позиционные аргументы. Для двух элементов это равносильно `gather(calls[0], calls[1])`. В TypeScript похожую операцию выполняет spread. Обрати внимание на разницу с `Promise.all`, которому обычно передают сам массив.

Числа примерные, `round` округляет их до десятых. В первом случае складываются обе паузы. Во втором за первые две десятых секунды успевает закончиться короткая операция, пока длинная ещё ждёт. Общая длительность близка к большей задержке с учётом накладных расходов. Выигрыш возникает при перекрытии ожидания ввода и вывода, или I/O.

**Типичная ошибка.** Сохранить `calls` для повторного замера и снова распаковать тот же список. Завершённую корутину повторно ожидать нельзя. Для каждого прогона заново вызови функции с теми же входными данными.

### Task и ограничение нагрузки

`asyncio.create_task` запускает корутину, не дожидаясь результата. Она начнёт выполняться при ближайшей паузе текущей. Так удобно начать долгую операцию, сделать что-то ещё и забрать результат позже.

```python
import asyncio

async def job(name: str) -> str:
    print("start", name)
    await asyncio.sleep(0.1)
    return f"{name} done"

async def main() -> None:
    task = asyncio.create_task(job("report"))
    print("created")
    await asyncio.sleep(0.02)
    print("main continues")
    print(await task)

asyncio.run(main())
```

```text
created
start report
main continues
report done
```

Сохраняй ссылку на задачу и дожидайся её. Задачу без ссылок Python может удалить до завершения, а её ошибка останется незамеченной.

Запустить тысячу запросов через `gather` технически легко, но внешний сервис ответит отказами. Число одновременных операций ограничивает `Semaphore`.

```python
import asyncio

active = 0
peak = 0

async def load(limit: asyncio.Semaphore, number: int) -> int:
    global active, peak
    async with limit:
        active += 1
        peak = max(peak, active)
        await asyncio.sleep(0.01)
        active -= 1
        return number

async def main() -> None:
    limit = asyncio.Semaphore(2)
    results = await asyncio.gather(*(load(limit, n) for n in range(5)))
    print(results, "peak", peak)

asyncio.run(main())
```

```text
[0, 1, 2, 3, 4] peak 2
```

Все пять операций завершились, но одновременно работали не больше двух. Порядок результатов по-прежнему совпадает с порядком аргументов. Тот же приём понадобится для запросов к языковой модели с ограничением числа вызовов.

### На собеседовании: gather

**How does asyncio.gather work?**

> It schedules several awaitables concurrently and returns their results in the order of the arguments. By default the first exception is raised to the caller, while the other tasks keep running. With return_exceptions=True I get exceptions as values.

Уточнение почти неизбежно: что станет с остальными задачами при ошибке? Они не отменяются. В Python 3.11 появился `asyncio.TaskGroup`, который при ошибке отменяет соседние задачи и дожидается их завершения.

**What is the difference between gather and TaskGroup?**

> gather is convenient for collecting results and can tolerate partial failures. TaskGroup gives structured concurrency: if one task fails, the others are cancelled, and nothing outlives the block. I use gather when partial results are useful, and TaskGroup when all tasks must succeed.

**What is the difference between await and create_task?**

> await waits for the result right now. create_task schedules the coroutine and lets me continue, and I await it later. Two sequential awaits of coroutines are not concurrent.

**How do you limit concurrency?** Назови `Semaphore` и причину: лимиты внешнего API, число подключений к базе, память. Без причины ответ выглядит заученным.

**You need to call an LLM for 10,000 documents. How would you do it?**

> I would not start ten thousand calls at once. I use a queue or a semaphore with a limit that fits the provider, set timeouts, retry temporary errors and save progress after each document, so a restart continues from the same place.

Полное решение относится к Advanced. Для среднего уровня достаточно назвать ограничение, timeout, повтор и сохранение прогресса.

## Что блокирует event loop

Если внутри `async def` идёт длинный расчёт без пауз, остальные операции в этом цикле ждут своей очереди. То же происходит при синхронном чтении из сети или вызове `time.sleep`. В JavaScript ты увидишь похожий эффект, если после получения ответа надолго занять поток вычислением в обычном цикле.

```python
import asyncio
import time

async def pause() -> None:
    print("start")
    time.sleep(0.1)
    print("end")

async def notify() -> None:
    print("notice")

async def main() -> None:
    await asyncio.gather(pause(), notify())

asyncio.run(main())
```

```text
start
end
notice
```

При стандартном запуске первая корутина удерживает поток всю паузу. Замени `time.sleep(0.1)` на `await asyncio.sleep(0.1)`. Теперь между `start` и `end` появится `notice`. Уведомление ничего не знает о задержке и могло быть отправлено сразу. По порядку строк видно, получил ли обработчик такую возможность.

**Типичная ошибка.** Обернуть блокирующий вызов в функцию с `async def` и ожидать, что он начнёт уступать управление. Проверь конкретную операцию внутри функции. Для HTTP-запросов выбери клиент с асинхронными методами.

### Как вынести блокирующую работу

Если async-версии библиотеки нет, вызов отправляют в отдельный поток через `asyncio.to_thread`. Цикл остаётся свободным.

```python
import asyncio
import time

def slow() -> str:
    time.sleep(0.2)
    return "file parsed"

async def notify() -> None:
    await asyncio.sleep(0.02)
    print("notice")

async def main() -> None:
    result, _ = await asyncio.gather(asyncio.to_thread(slow), notify())
    print(result)

asyncio.run(main())
```

```text
notice
file parsed
```

Уведомление ушло, пока синхронная функция спала в другом потоке. Для долгих вычислений на Python поток не поможет из-за GIL: нужен отдельный процесс или worker с очередью. Подчёркивание в имени `_` показывает, что второе значение намеренно не используется.

В веб-сервере цена ошибки выше, чем в скрипте. Один обработчик с `time.sleep(5)` остановит на пять секунд всех клиентов этого процесса, включая проверку работоспособности.

### На собеседовании: блокировки

**Why can a blocking function freeze an asynchronous application?**

> The event loop runs in one thread. A blocking call does not return control to it, so no other task can continue. I replace it with an async library, or move it to a thread with asyncio.to_thread. CPU-heavy work goes to another process.

**How would you find what blocks the loop?**

> I look for synchronous HTTP clients, time.sleep, file and CPU work inside async functions. asyncio debug mode logs slow callbacks, and latency of a trivial endpoint shows the problem in production.

Режим отладки включают через `asyncio.run(main(), debug=True)`. По умолчанию он предупреждает о шагах дольше 0,1 секунды.

**When would you not use async?** Когда программа выполняет несколько операций подряд, нагрузка вычислительная или вся команда работает с синхронными библиотеками. Async добавляет сложность, поэтому нужен выигрыш, который можно измерить.

## HTTPX и локальный источник данных

Установи HTTPX командой `uv add httpx`. Клиент `AsyncClient` формирует запрос из базового адреса и пути. В обычной программе транспорт отправляет запрос по сети. Здесь `MockTransport` передаёт объект запроса нашей функции в том же процессе. Можно точно задать задержку и ответ, даже когда магазин недоступен.

```python
import asyncio
import httpx

async def mock(request: httpx.Request) -> httpx.Response:
    await asyncio.sleep(0.01)
    return httpx.Response(200, json={"path": request.url.path})

async def main() -> None:
    transport = httpx.MockTransport(mock)
    async with httpx.AsyncClient(
        base_url="https://shop.test", transport=transport
    ) as client:
        response = await client.get("/receipts/41")
        response.raise_for_status()
        print(response.status_code, response.json()["path"])

asyncio.run(main())
```

```text
200 /receipts/41
```

Блок `async with` открывает клиент и обеспечивает его закрытие при выходе, в том числе при исключении. Внутри одного блока можно передать клиент нескольким функциям. Дождись всех запросов до выхода из него. Путь доступен через `request.url.path`, поэтому один обработчик может выбирать разные ответы по ключу словаря.

Вызов `await client.get(...)` возвращает ответ с уже прочитанным телом. Метод `json()` разбирает его синхронно. В отличие от `response.json()` у браузерного Fetch API, здесь дополнительный `await` не нужен. При известном формате ответа из примера можно сразу извлечь поле по ключу.

**Типичная ошибка.** Создавать новый клиент внутри каждого прохода цикла. На настоящей сети это лишает запросы возможности использовать общее соединение повторно. В тесте с локальным транспортом разница во времени может остаться незаметной.

### Timeout

Внешний сервис может не ответить никогда. HTTPX по умолчанию ждёт пять секунд на каждом этапе: подключение, отправка, чтение, получение соединения из pool. Значение меняют через `httpx.AsyncClient(timeout=2.0)`. Общее время нескольких операций ограничивает `asyncio.timeout`.

```python
import asyncio

async def main() -> None:
    try:
        async with asyncio.timeout(0.05):
            await asyncio.sleep(1)
    except TimeoutError:
        print("too slow")

asyncio.run(main())
```

```text
too slow
```

По истечении срока работа внутри блока отменяется, и возникает `TimeoutError`. Срок выбирают от пользователя: если карточка должна открыться за две секунды, источник не может получить десять.

### На собеседовании: HTTP-клиент

**Why reuse one HTTP client?**

> It keeps a connection pool, so requests to the same host skip a new TCP and TLS handshake. I create the client at application start and close it at shutdown.

**Why does every external call need a timeout?**

> Without it a slow dependency holds my requests and connections until everything waits. A timeout turns an unknown delay into an error I can handle.

**How do you test code that calls an external API?**

> I replace the transport with a mock, so the test controls status codes, bodies and delays without a network. I test success, a timeout and an error status. A small separate check can call the real sandbox.

`MockTransport` подменяет только передачу по сети. Построение адреса, разбор JSON и `raise_for_status` остаются настоящими, поэтому такой тест ловит больше ошибок, чем замена всей функции.

## Ошибка одного источника

Ответ со статусом 503 означает, что сервер сообщил о недоступности услуги. Сам запрос при этом получил ответ. Вызов `raise_for_status()` для такого ответа поднимает `httpx.HTTPStatusError`. У исключения есть `response` с кодом статуса. Если соединение установить не удалось, возможен `httpx.RequestError`, у которого ответа может вообще не быть.

По умолчанию `gather` передаёт первое возникшее исключение ожидающему коду. Другие операции автоматически из-за этого не прекращаются, но общего списка ты не получишь. При `return_exceptions=True` он дождётся остальных и положит исключения на соответствующие позиции. Посмотри, как отличить отказ от корректного нулевого результата.

```python
import asyncio
import httpx

async def mock(request: httpx.Request) -> httpx.Response:
    await asyncio.sleep(0.01)
    if request.url.path == "/archive":
        return httpx.Response(503)
    return httpx.Response(200, json={"count": 0})

async def count(client: httpx.AsyncClient, path: str) -> int:
    response = await client.get(path)
    response.raise_for_status()
    return response.json()["count"]

async def main() -> None:
    async with httpx.AsyncClient(
        base_url="https://shop.test", transport=httpx.MockTransport(mock)
    ) as client:
        results = await asyncio.gather(
            count(client, "/archive"), count(client, "/inbox"),
            return_exceptions=True,
        )
        for item in results:
            if isinstance(item, httpx.HTTPStatusError):
                print("unavailable", item.response.status_code)
            elif isinstance(item, BaseException):
                raise item
            else:
                print("count", item)

asyncio.run(main())
```

```text
unavailable 503
count 0
```

Вторая проверка повторно поднимает любое неожиданное исключение. Например, опечатка в ключе `count` должна стать заметна разработчику. Для последовательного запуска перехватывай ожидаемую ошибку через `try/except` внутри каждой итерации, как при обработке записей в занятии 01.

**Типичная ошибка.** Заменить любой отказ нулём. Тогда оператор решит, что архив проверен и в нём нет сообщений. Сохраняй информацию о сбое отдельно от содержимого ответа.

### Повторы и частичный ответ

Не каждую ошибку имеет смысл повторять. Код 503, 429 и обрыв связи часто временные. Код 400 или 404 при повторе не изменится. Между попытками делают растущую паузу, а число попыток ограничивают. Повторять запрос, который создаёт платёж, можно, только если сервер умеет распознавать повтор.

Для каждого источника заранее реши, обязателен ли он. Без данных заказа карточку показывать нельзя. Без статуса доставки можно, если явно написать, что он недоступен. Такой подход называют graceful degradation.

### На собеседовании: сбои

**How would you keep successful results if one HTTP request failed?**

> I handle the error inside each fetch function, or use gather with return_exceptions=True and then separate results from exceptions. I return the available data and mark the missing source explicitly. Unexpected exceptions are re-raised.

**Which errors would you retry?**

> Temporary ones: timeouts, connection errors, 429 and 503. I use a limited number of attempts with exponential backoff and respect the Retry-After header. I do not retry validation errors.

### Как рассказать о сборе данных

> My assistant needs data from five services before it answers. The requests are independent, so I run them concurrently with asyncio.gather through one HTTPX client. In my test with simulated delays the time dropped from 1.5 to 0.5 seconds, which is the slowest source. If one service fails, the operator still sees the other data and a clear mark that the source is unavailable.

Честно назови задержки смоделированными. Затем объясни, почему итог равен самому медленному источнику, а не сумме: именно этот вопрос последует.

## Практика

За 10 минут собери карточку заказа 41 из пяти источников в файле `context_demo.py`. Источники независимы. Начни с готовой заготовки.

```python
import asyncio

import httpx

SOURCES = {
    "/orders/41": (0.3, 200, {"status": "paid"}),
    "/customers/41": (0.2, 200, {"language": "ru"}),
    "/payments/41": (0.4, 200, {"paid": True}),
    "/shipping/41": (0.1, 503, {}),
    "/stock/41": (0.5, 200, {"available": False}),
}

async def mock(request: httpx.Request) -> httpx.Response:
    delay, status, body = SOURCES[request.url.path]
    await asyncio.sleep(delay)
    return httpx.Response(status, json=body)
```

1. За семь минут напиши функцию чтения одного источника и собери все пять последовательно, затем через `gather`. Успешные ответы сложи в словарь по пути, коды ошибок в отдельный словарь.
2. За три минуты измерь оба способа с округлением до десятых и сравни словари.

Словари одинаковы, время примерное.

```text
{'/orders/41': {'status': 'paid'}, '/customers/41': {'language': 'ru'}, '/payments/41': {'paid': True}, '/stock/41': {'available': False}}
{'/shipping/41': 503}
sequential 1.5
concurrent 0.5
```

Проверь, что ответ склада со значением `False` не потерялся: «товара нет» и «склад недоступен» означают разное.

## Что нужно уметь после занятия

- Создать асинхронную функцию и запустить её из скрипта.
- Выполнить несколько HTTP-запросов конкурентно через один клиент.
- Сопоставить результаты `asyncio.gather` с исходными запросами.
- Обработать ошибку внешнего API и сохранить остальные ответы.
- Объяснить преимущество async I/O на измеренных задержках.
- Найти блокирующую операцию по порядку событий.

## Контрольные вопросы

1. What is a coroutine?
2. What does `await` actually do?
3. How does `asyncio.gather` work?
4. What happens when you call an async function without awaiting it?
5. Why can a blocking function freeze an asynchronous application?
6. How does async/await work?
7. What is the difference between concurrency and parallelism?
