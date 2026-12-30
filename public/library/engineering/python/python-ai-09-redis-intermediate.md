---
id: python-ai-09-redis-intermediate
title: '09. Redis — Intermediate'
description: 'Как ускорить частые запросы через cache-aside, выбрать срок жизни, вовремя сбросить кеш и вынести медленную работу из ответа API.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - redis
  - caching
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Руководитель поддержки держит отчёт открытым, и страница обновляет его каждые две секунды. Каждый раз база заново соединяет две таблицы, хотя новых обращений за это время не было. Когда отчёт откроют двадцать человек, одинаковую работу база будет делать двадцать раз.

Готовый ответ можно запомнить. Но тогда появится другой вопрос: клиент создал обращение, а в отчёте его нет. Кому верить? В этом занятии научимся хранить копию данных в Redis, ограничивать её срок и удалять, когда исходные данные изменились.

Вторая задача касается ожидания. Клиенту AI Customer Support Assistant v1 незачем ждать, пока система отправит уведомление оператору. Такую работу выполним после ответа. Позже тем же способом разгрузим обработку документов и вызовы модели.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–14  | Redis и структуры данных |
| 14–23  | Cache-aside              |
| 23–28  | TTL                      |
| 28–35  | Invalidation             |
| 35–45  | Background jobs          |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Почему данные в словаре процесса не видит второй запущенный процесс?
2. В какой момент транзакции новое обращение становится видно другим?
3. Кто решает, что вернуть клиенту при отсутствии записи: repository или service?
4. Как FastAPI получает общий на всё приложение объект через `Depends`?

## Redis и простые операции

Redis хранит пары «ключ и значение» в оперативной памяти и работает отдельным сервером. Поэтому чтение занимает доли миллисекунды, а данные доступны всем процессам приложения. Словарь Python тоже быстрый, но у каждого процесса он свой и исчезает при перезапуске.

Основная база по-прежнему PostgreSQL. В Redis кладут то, что не жалко потерять или легко вычислить снова: готовые ответы, счётчики, временные коды.

Сервер Redis запустим в занятии 10 вместе с остальными сервисами. Пока возьмём библиотеку `fakeredis`: она повторяет поведение Redis внутри процесса. Установи обе командой `uv add redis fakeredis`.

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    await redis.set("greeting", "Здравствуйте")
    print(await redis.get("greeting"), await redis.get("missing"))

    await redis.set("replies:41", 1)
    print(await redis.incr("replies:41"))
    print(repr(await redis.get("replies:41")))
    await redis.aclose()

asyncio.run(main())
```

```text
Здравствуйте None
2
'2'
```

Для отсутствующего ключа приходит `None`. Команда `incr` увеличивает число прямо на сервере, поэтому два одновременных запроса не потеряют обновление. Обрати внимание на кавычки в последней строке: Redis вернул текст, хотя мы записывали число. Без `decode_responses=True` пришли бы байты.

Двоеточие в `replies:41` это соглашение об именах. По нему видно, что хранится и к чему относится. Для настоящего сервера клиент создают так: `Redis.from_url("redis://localhost:6379/0", decode_responses=True)` из модуля `redis.asyncio`. Методы те же, что у `ioredis` в Node.js.

**Типичная ошибка.** Записать словарь через `set` и ждать словарь обратно. Redis принимает строки, байты и числа. Структуру сначала превращают в JSON через `json.dumps`, а при чтении разбирают через `json.loads`.

### Структуры данных

Redis умеет больше, чем хранить строки. Подходящая структура избавляет от лишнего чтения и разбора JSON.

| Структура  | Команды              | Пример                     |
| ---------- | -------------------- | -------------------------- |
| String     | `SET`, `GET`, `INCR` | готовый ответ, счётчик     |
| Hash       | `HSET`, `HGETALL`    | поля профиля               |
| List       | `RPUSH`, `BLPOP`     | простая очередь            |
| Set        | `SADD`, `SISMEMBER`  | уникальные посетители      |
| Sorted set | `ZADD`, `ZRANGE`     | рейтинг, задачи по времени |

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    await redis.hset("agent:7", mapping={"name": "Олег", "status": "online"})
    await redis.hset("agent:7", "status", "busy")
    print(await redis.hgetall("agent:7"))

    await redis.sadd("viewers", "anna", "oleg", "anna")
    print(await redis.scard("viewers"))

    await redis.zadd("closed", {"anna": 12, "oleg": 30, "ira": 21})
    top = await redis.zrange("closed", 0, 1, desc=True, withscores=True)
    for name, count in top:
        print(name, int(count))
    await redis.aclose()

asyncio.run(main())
```

```text
{'name': 'Олег', 'status': 'busy'}
2
oleg 30
ira 21
```

В hash изменилось одно поле, остальные не пришлось перезаписывать. Set сам убрал повтор. Sorted set держит элементы в порядке счёта, поэтому двух лучших операторов он отдаёт без сортировки в приложении.

### Почему Redis быстрый

Данные лежат в памяти, а не на диске. Структуры простые, и большинство команд затрагивает один ключ. Команды выполняет один поток по очереди, поэтому между ними нет борьбы за блокировки. Отсюда важное следствие: каждая команда атомарна, но одна медленная задерживает всех. Команда `KEYS *` на миллионах ключей остановит работу остальных клиентов, вместо неё используют `SCAN`.

Большая часть времени запроса уходит на сеть. Десять отдельных `GET` означают десять поездок к серверу. `MGET` или pipeline отправляют их вместе.

### Сохранность и память

Redis может записывать данные на диск. RDB сохраняет снимок через промежутки времени, и изменения после последнего снимка пропадут. AOF записывает каждую команду и теряет меньше, но файл больше. Для кеша сохранность часто не нужна совсем.

Память ограничена. Когда она заканчивается, поведение задаёт политика eviction. С `noeviction` новые записи завершаются ошибкой. С `allkeys-lru` удаляются ключи, которыми давно не пользовались, для кеша это разумный выбор. Очередь задач в такой Redis класть нельзя: задача может исчезнуть.

### На собеседовании: Redis

**Why would you use Redis?**

> It is an in-memory data store, so reads and writes are very fast. I use it for caching, counters, rate limiting, sessions and simple queues. It is shared between application instances. I do not use it as the main source of truth, because memory is limited and durability is weaker than in a relational database.

**Why is Redis fast?**

> Data is in memory, the structures are efficient, and commands run in a single thread, so there is no lock contention. Network round trips are usually the main cost, so I batch commands with a pipeline.

**Is Redis single-threaded?** Команды выполняет один поток. Работа с сетью и некоторые фоновые операции в новых версиях используют дополнительные потоки. Точнее сказать «command execution is single-threaded».

**How is it different from a dictionary in your application?** Словарь принадлежит одному процессу, не имеет сроков жизни и пропадает при перезапуске. При двух экземплярах приложения у каждого будет своя версия данных.

### Несколько команд вместе

Pipeline отправляет команды одним сообщением. С `transaction=True`, это значение по умолчанию, Redis выполняет их подряд, не вставляя между ними чужие команды.

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    async with redis.pipeline(transaction=True) as pipe:
        pipe.incr("visits")
        pipe.expire("visits", 60)
        pipe.get("visits")
        print(await pipe.execute())
    await redis.aclose()

asyncio.run(main())
```

```text
[1, True, '1']
```

Результаты приходят списком в порядке команд. Такая транзакция отличается от транзакции PostgreSQL: если одна команда завершилась ошибкой, остальные не отменяются.

**Does Redis support transactions?**

> Yes, MULTI and EXEC run a group of commands without interleaving, but there is no rollback if one command fails. For logic with conditions I use a Lua script, which also runs atomically.

**What happens when Redis runs out of memory?**

> It depends on the eviction policy. With noeviction, writes fail. With allkeys-lru, Redis removes the least recently used keys. For a cache I choose LRU and set TTLs. For a queue I do not allow eviction and monitor memory.

## Cache-aside

Cache-aside описывает порядок действий. Сначала спроси кеш. Если значение есть, верни его: это cache hit. Если нет, это cache miss: прочитай базу, положи копию в кеш и верни её. Приложение само управляет обоими хранилищами, Redis о базе ничего не знает.

Возьмём карточку товара. Функция `load_product` изображает медленный запрос и считает обращения к базе.

```python
import asyncio
import json

from fakeredis import FakeAsyncRedis

queries = 0

async def load_product(product_id: int) -> dict[str, str | int]:
    global queries
    queries += 1
    return {"id": product_id, "name": "Чайник"}

async def get_product(
    redis: FakeAsyncRedis, product_id: int
) -> dict[str, str | int]:
    key = f"product:{product_id}"
    cached = await redis.get(key)
    if cached is not None:
        return json.loads(cached)
    product = await load_product(product_id)
    await redis.set(key, json.dumps(product), ex=60)
    return product

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    first = await get_product(redis, 5)
    second = await get_product(redis, 5)
    print(first == second, queries)
    await get_product(redis, 6)
    print(queries, sorted(await redis.keys("product:*")))
    await redis.aclose()

asyncio.run(main())
```

```text
True 1
2 ['product:5', 'product:6']
```

Два запроса товара 5 обошлись одним обращением к базе. Товар 6 хранится под другим ключом, поэтому для него понадобилось новое. Слово `global` нужно, чтобы функция меняла переменную модуля. Команда `keys` удобна для примера, но просматривает все ключи, и на рабочем сервере её не используют.

Ключ должен включать всё, от чего зависит ответ. Если название показывают на двух языках, язык тоже входит в ключ.

**Типичная ошибка.** Сохранить под общим ключом ответ, который зависит от пользователя. Первый клиент заполнит кеш своими заказами, второй получит их же. Добавляй в ключ идентификатор пользователя или не кешируй такой ответ.

### Другие стратегии

Cache-aside не единственный вариант. Различие в том, кто и когда пишет в кеш.

| Стратегия     | Как работает                            | Цена                                  |
| ------------- | --------------------------------------- | ------------------------------------- |
| Cache-aside   | приложение читает кеш, при промахе базу | первый запрос медленный               |
| Write-through | запись сразу идёт в кеш и базу          | запись медленнее, кешируется и лишнее |
| Write-behind  | запись в кеш, в базу позже              | при сбое данные теряются              |

Для большинства API хватает cache-aside: он прост и продолжает работать, если кеш пуст.

### Что стоит кешировать

Хороший кандидат отвечает трём условиям: его часто читают, редко меняют и дорого вычислять. Отчёт, карточка товара и список тарифов подходят. Уникальный поисковый запрос не подходит: второго такого же не будет.

Пользу измеряют через hit ratio, долю ответов из кеша. При 95 процентах база получает в двадцать раз меньше запросов. При 10 процентах кеш добавляет сложность и почти не помогает.

В AI-приложениях кешируют embeddings одинаковых текстов: результат не меняется, а каждый вызов стоит денег. Ответ модели кешировать сложнее, потому что он зависит от всего контекста диалога и версии prompt. Всё это придётся включить в ключ.

### Если Redis недоступен

Кеш ускоряет работу, но без него приложение должно жить. Ошибку подключения перехватывают и читают из базы.

```python
import asyncio
from unittest.mock import AsyncMock

from redis.exceptions import ConnectionError as RedisConnectionError

async def read_cache(redis, key: str) -> str | None:
    try:
        return await redis.get(key)
    except RedisConnectionError:
        print("cache is down")
        return None

async def main() -> None:
    broken = AsyncMock()
    broken.get.side_effect = RedisConnectionError
    cached = await read_cache(broken, "report")
    print(cached or "answer from database")

asyncio.run(main())
```

```text
cache is down
answer from database
```

Объект `AsyncMock` здесь изображает сломанный Redis, подробнее о таких заменах в занятии 10. Помни о последствии: при отказе кеша вся нагрузка разом придёт на базу. Поэтому задают короткий timeout и следят за запасом мощности.

### На собеседовании: стратегия

**How does the cache-aside pattern work?**

> The application checks the cache first. On a hit it returns the cached value. On a miss it reads the database, stores the result with a TTL and returns it. On updates I change the database first and then delete the key.

**What would you not cache?**

> Data that must be exact at the moment of a decision, such as a balance before a payment. Also data that is rarely requested twice, and personal data under a shared key.

**What is a cache stampede?**

> A popular key expires and many requests miss at the same time, so all of them hit the database. A lock around recomputation, early refresh or a random addition to the TTL helps.

Подробное решение относится к Advanced, но термин знать полезно: это обычное продолжение разговора о TTL.

### Уровни кеширования

Redis не единственное место для кеша. Браузер хранит ответы по заголовку `Cache-Control`. CDN отдаёт общие файлы с ближайшего сервера. Память процесса подходит для неизменных настроек, как `@lru_cache` из занятия 05. Redis занимает место между приложением и базой, когда копия нужна нескольким процессам.

Чем ближе кеш к пользователю, тем быстрее ответ и тем труднее его сбросить. Ответ из браузера клиента сервер уже не удалит. Поэтому личные ответы помечают `private` или `no-store`, а общий кеш используют для одинаковых для всех данных.

**A page is slow. Would you add a cache first?**

> No. First I measure where the time goes. If a query lacks an index, I fix the query. A cache helps when the work is already reasonable but repeated too often. Otherwise it hides the problem and adds invalidation.

Это проверка зрелости. Кеш поверх плохого запроса сделает первый ответ таким же медленным, а отладку труднее.

## TTL

TTL (time to live) задаёт срок жизни ключа. После него Redis удаляет значение сам. Срок ограничивает, насколько устаревшими могут быть данные, даже если ты забыл обновить кеш.

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    await redis.set("code:anna", "4821", ex=1)
    await redis.set("shop:name", "Demo Shop")
    print(await redis.ttl("code:anna"), await redis.ttl("shop:name"))
    await asyncio.sleep(1.1)
    print(await redis.get("code:anna"), await redis.get("shop:name"))
    await redis.aclose()

asyncio.run(main())
```

```text
1 -1
None Demo Shop
```

Параметр `ex` задаёт срок в секундах. Значение `-1` у второго ключа означает, что срока нет, и он останется до удаления.

Срок выбирают по вопросу «сколько минут неправильных данных допустимо». Для описания товара подойдёт час, для остатка на складе несколько секунд. Баланс клиента перед списанием берут из базы, а не из кеша.

**Типичная ошибка.** Забыть `ex`. Кеш начнёт расти, а устаревшие значения будут жить неделями. Заодно помни, что новый `set` без `ex` снимает прежний срок с ключа.

### Как обосновать срок

Начни с вопроса бизнеса: что произойдёт, если показать данные минутной давности? Для отчёта ничего, для остатка последнего товара возможна лишняя продажа. Затем посмотри на частоту изменений и стоимость вычисления.

Одинаковый срок у тысяч ключей, созданных одновременно, приведёт к одновременному истечению. Небольшая случайная добавка, jitter, распределяет их: например, 300 секунд плюс случайные 0–30.

Отсутствие данных тоже можно кешировать. Если несуществующий товар запрашивают постоянно, каждый раз идёт запрос в базу. Короткая запись «не найдено» на несколько секунд снимает нагрузку. Отличай её от промаха: храни явную метку, а не `None`.

TTL пригодится и вне кеша. Счётчик с коротким сроком ограничивает частоту запросов.

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def allow(redis: FakeAsyncRedis, user: str, limit: int) -> bool:
    key = f"rate:{user}"
    count = await redis.incr(key)
    if count == 1:
        await redis.expire(key, 60)
    return count <= limit

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    print([await allow(redis, "anna", limit=3) for _ in range(5)])
    print(await allow(redis, "oleg", limit=3))
    await redis.aclose()

asyncio.run(main())
```

```text
[True, True, True, False, False]
True
```

У каждого пользователя своё окно в минуту. Команда `INCR` атомарна, поэтому параллельные запросы не проскочат. Слабых мест два. На стыке окон пользователь может сделать двойную норму. А если процесс упадёт между `incr` и `expire`, счётчик останется навсегда, поэтому в рабочем коде обе команды объединяют в транзакцию Redis или скрипт.

### На собеседовании: TTL

**How do you choose a TTL?**

> I ask how stale the data may be for the business. Then I look at how often it changes and how expensive it is to compute. I add some jitter so that keys do not expire together, and I watch the hit ratio.

**How would you implement a rate limiter?**

> The simplest version is a counter in Redis per user and time window: increment, set expiration on the first request, reject above the limit. It allows bursts at window borders. A sliding window or token bucket is smoother.

Для среднего уровня достаточно первого варианта с честно названным недостатком.

## Invalidation

Invalidation означает, что копию убирают, потому что исходные данные изменились. Срок жизни сработает и сам, но клиент не должен видеть старую цену ещё час. Надёжный порядок такой: сначала сохрани изменение в базе, затем удали ключ. Следующее чтение возьмёт свежие данные и снова заполнит кеш.

```python
import asyncio

from fakeredis import FakeAsyncRedis

prices = {5: 40}

async def get_price(redis: FakeAsyncRedis, product_id: int) -> int:
    key = f"price:{product_id}"
    cached = await redis.get(key)
    if cached is not None:
        return int(cached)
    await redis.set(key, prices[product_id], ex=60)
    return prices[product_id]

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    print(await get_price(redis, 5))
    prices[5] = 35
    print("stale", await get_price(redis, 5))
    await redis.delete("price:5")
    print("fresh", await get_price(redis, 5))
    await redis.aclose()

asyncio.run(main())
```

```text
40
stale 40
fresh 35
```

Словарь `prices` здесь вместо базы. После изменения цены кеш ничего о ней не узнал и вернул 40. Удаление ключа исправило ответ.

Почему удалять, а не записывать новое значение? При удалении остаётся одно место, где значение собирают для кеша, и формат не разойдётся. Кроме того, товар, который никто не смотрит, не займёт память.

**Типичная ошибка.** Удалить ключ до `commit`. Между удалением и сохранением другой запрос прочитает старые данные и вернёт их в кеш на весь срок. Сначала сохрани, потом удаляй. Даже при верном порядке остаётся редкий случай, когда параллельное чтение запишет старое значение. Поэтому TTL нужен и вместе с явным удалением.

### Как находить связанные ключи

Одно изменение часто затрагивает несколько ответов: карточку товара, список категории, результаты поиска. Удалять по шаблону дорого. Есть три распространённых решения.

Первое: короткий TTL для списков и явное удаление для карточки. Второе: хранить рядом множество связанных ключей и удалять их все. Третье: включить в ключ номер версии. При изменении версия растёт, и старые ключи больше никто не читает, а их уберёт TTL.

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def list_key(redis: FakeAsyncRedis, page: int) -> str:
    version = await redis.get("products:version") or "0"
    return f"products:v{version}:page:{page}"

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    await redis.set(await list_key(redis, 1), "old list", ex=300)
    await redis.incr("products:version")
    key = await list_key(redis, 1)
    print(key, await redis.get(key))
    await redis.aclose()

asyncio.run(main())
```

```text
products:v1:page:1 None
```

Одно увеличение счётчика сделало недействительными сразу все страницы. Цена: дополнительное чтение версии перед каждым обращением.

Полностью согласовать кеш и базу без общей транзакции нельзя. Поэтому заранее решают, какое расхождение допустимо, и ограничивают его сроком. Это называют eventual consistency: через некоторое время данные совпадут.

### На собеседовании: invalidation

**What is cache invalidation?**

> It is removing or replacing cached data when the source changes. The usual approach is to update the database, commit, and delete the key, so the next read loads fresh data. A TTL is the safety net.

**Why is it considered hard?**

> One change can affect many cached values, and the cache and the database are updated separately. Concurrent reads may put an old value back. So I keep keys predictable, limit staleness with a TTL and avoid caching where stale data is dangerous.

**Why delete the key instead of updating it?**

> Deleting is simpler and safer. Two concurrent updates could write values in the wrong order, and I would keep a stale value. After a delete the next read takes the current state from the database.

Последний ответ стоит сопроводить примером с двумя запросами: цена 35, затем 30. База сохранила 30, а запись в кеш от первого запроса пришла позже и оставила 35.

**What if the database is updated but deleting the key fails?**

> The cache stays stale until the TTL expires. I log the error and may retry the delete. For critical data I would not rely on the cache at all.

Ошибка удаления не должна отменять уже сохранённое изменение. Клиент получил верный результат, а отчёт догонит его после истечения срока.

## Background jobs

Клиенту важен номер обращения, а уведомление оператора может подождать. FastAPI умеет выполнить функцию после отправки ответа. Для этого обработчик объявляет параметр `BackgroundTasks` и добавляет в него работу.

```python
from fastapi import BackgroundTasks, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()
log: list[str] = []

def send_survey(email: str) -> None:
    log.append(f"survey to {email}")

@app.post("/reviews", status_code=202)
async def create_review(email: str, tasks: BackgroundTasks) -> dict[str, int]:
    tasks.add_task(send_survey, email)
    return {"sent_before_response": len(log)}

client = TestClient(app)
response = client.post("/reviews", params={"email": "anna@shop.test"})
print(response.status_code, response.json())
print(log)
```

```text
202 {'sent_before_response': 0}
['survey to anna@shop.test']
```

В `add_task` передают саму функцию и её аргументы отдельно, без вызова. На момент ответа список ещё пуст, затем работа выполнилась. Код 202 говорит, что запрос принят, а обработка закончится позже.

Такие задачи живут в памяти того же процесса. Если сервер упадёт сразу после ответа, уведомление потеряется. Когда работа важная или долгая, её кладут в очередь, а выполняет отдельный процесс, который называют worker. Простейшую очередь даёт список Redis.

```python
import asyncio
import json

from fakeredis import FakeAsyncRedis

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    for order_id in [41, 42]:
        await redis.rpush("jobs", json.dumps({"order_id": order_id}))
    while job := await redis.blpop(["jobs"], timeout=1):
        queue, raw = job
        print(queue, json.loads(raw)["order_id"])
    print("no more jobs")
    await redis.aclose()

asyncio.run(main())
```

```text
jobs 41
jobs 42
no more jobs
```

`rpush` добавляет задачу в конец, `blpop` забирает первую и ждёт до секунды, если список пуст. Оператор `:=` присваивает результат и сразу проверяет его в условии. В примере обе роли играет один процесс, а в проекте отправитель и worker запущены отдельно. Что делать, если worker упал с задачей в руках, разберём на Advanced.

**Типичная ошибка.** Передать в фоновую задачу session из запроса. К моменту выполнения она может быть закрыта. Передавай идентификатор и открывай новую session внутри задачи.

### Выбор способа

| Способ            | Подходит                 | Ограничение                     |
| ----------------- | ------------------------ | ------------------------------- |
| `BackgroundTasks` | короткая неважная работа | теряется при остановке процесса |
| Очередь и worker  | важная или долгая работа | нужен ещё один процесс          |
| Планировщик       | отчёт каждую ночь        | не реагирует на событие сразу   |

Готовые библиотеки, например Celery, arq и Dramatiq, добавляют повторы, расписание и наблюдение. Писать собственную очередь на списках в рабочем проекте обычно не стоит, но её устройство помогает понять готовую.

У простого списка есть пробел: `BLPOP` удаляет задачу сразу. Если worker упадёт, она потеряна. Надёжные очереди ждут подтверждения и возвращают неподтверждённую задачу другим. Тогда возможна обратная ситуация: работа выполнена, но подтверждение не дошло, и задача выполнится второй раз. Гарантию «хотя бы один раз» называют at-least-once.

Отсюда требование: повторное выполнение не должно вредить. Такое свойство называют idempotency. Установить статус «отправлено» можно дважды, а начислить 30 бонусов дважды нельзя. Простая защита запоминает номер выполненной задачи.

Тяжёлые вычисления не помещай в `BackgroundTasks` с `async def`: они займут event loop, и сервер перестанет отвечать остальным. Обработка документов и расчёт embeddings должны идти в отдельном процессе.

### На собеседовании: фоновые задачи

**When is a background task not enough and a queue is needed?**

> A background task lives in the web process and is lost on restart. I use a queue when the job is important, long, needs retries or must scale separately. A worker takes jobs from the queue, so the API stays responsive.

**What does idempotent mean?**

> Running the same operation again gives the same result as running it once. It matters because queues usually deliver at least once, so a job may be repeated.

**A user uploads a large document. How do you process it?**

> The API stores the file, creates a job with a status and returns 202 with the job id. A worker processes the document and updates the status. The client polls the status or receives an event.

Этот сценарий почти точно повторит загрузку документов для RAG в модуле 4. Подготовь его заранее: на собеседовании AI Engineer он встречается очень часто.

### Повторы и статус задачи

Внешний сервис может временно не отвечать. Задачу повторяют с растущей паузой: через 1, 2, 4 секунды. Это exponential backoff. К паузе добавляют случайную часть, чтобы сотни задач не повторились одновременно. Ошибку в самих данных повторять бессмысленно. После нескольких неудач задачу переносят в отдельную очередь, dead letter queue, где её разберёт человек.

Проверка повтора в коде опирается на номер задачи.

```python
import asyncio

from fakeredis import FakeAsyncRedis

async def handle(redis: FakeAsyncRedis, job_id: str) -> str:
    is_new = await redis.set(f"done:{job_id}", 1, nx=True, ex=3600)
    return "bonus added" if is_new else "already done"

async def main() -> None:
    redis = FakeAsyncRedis(decode_responses=True)
    print(await handle(redis, "job-7"))
    print(await handle(redis, "job-7"))
    await redis.aclose()

asyncio.run(main())
```

```text
bonus added
already done
```

Параметр `nx=True` записывает ключ, только если его ещё нет. Проверка и запись выполняются одной командой, поэтому два worker не начнут одну задачу вместе. Слабое место: если worker упадёт после отметки, но до начисления, работа потеряется. Поэтому для денег отметку сохраняют в основной базе одной транзакцией с результатом.

**How do you handle a job that keeps failing?**

> I retry temporary errors with exponential backoff and a limit. After that the job goes to a dead letter queue with the error, and an alert tells the team. I do not retry invalid data.

### Как рассказать о Redis в проекте

> The operator report was requested every few seconds, so I cached it in Redis with a one-minute TTL. When a ticket is created, the API commits it and deletes the cached report. If Redis is unavailable, the cache can be skipped, because PostgreSQL is the source of truth. For long work, such as document processing, I would add a queue with a separate worker.

Говори о пропуске кеша при сбое только в том случае, если добавил такую обработку в свой проект.

## Практика

За 10 минут закешируй отчёт в `support-assistant` и сбрасывай кеш при новом обращении.

1. За три минуты добавь настройки `redis_url` со значением `None` и `cache_seconds` со значением 60. В `cache.py` напиши `get_redis` с `@lru_cache`: без адреса она возвращает `FakeAsyncRedis`, с адресом клиент `Redis.from_url`.
2. За семь минут закешируй `GET /report` под ключом `report` после проверки роли. В заголовке `X-Cache` сообщай `hit` или `miss`: объяви параметр `response: Response` и запиши значение в `response.headers`. После успешного создания обращения удаляй ключ.

Начни с пустой базы: удали `support.db`, примени миграции, запусти `init_db.py` и `create_users.py`. Проверка `check_cache.py`.

```python
from fastapi.testclient import TestClient

from main import app

with TestClient(app) as client:
    form = {"username": "oleg@shop.test", "password": "oleg-pass"}
    token = client.post("/login", data=form).json()["access_token"]
    client.headers["Authorization"] = f"Bearer {token}"
    for step in ["read", "read", "create", "read"]:
        if step == "create":
            body = {"order_id": 43, "text": "Нужен трек"}
            print(client.post("/tickets", json=body).status_code)
            continue
        response = client.get("/report")
        print(response.headers["X-Cache"], len(response.json()))
```

```text
miss 0
hit 0
201
miss 1
```

Убери удаление ключа и повтори на пустой базе. Последняя строка станет `hit 0`. Объясни, как долго отчёт оставался бы неверным.

## Что нужно уметь после занятия

- Объяснить, какие данные стоит хранить в Redis, а какие в основной базе.
- Реализовать cache-aside с понятным ключом.
- Выбрать TTL по допустимому возрасту данных.
- Сбросить кеш после изменения в правильном порядке.
- Выполнить работу после ответа через `BackgroundTasks`.
- Объяснить, когда вместо фоновой задачи нужна очередь.

## Контрольные вопросы

1. Why would you use Redis?
2. What is cache invalidation?
3. How does the cache-aside pattern work?
4. How do you choose a TTL for a cached value?
5. Why delete a cache key after the commit instead of updating it?
6. How would you implement a simple rate limiter?
7. When is a background task not enough and a queue is needed?
