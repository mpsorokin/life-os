---
id: python-ai-06-sqlalchemy-intermediate
title: '06. SQLAlchemy — Intermediate'
description: 'Как перенести обращения магазина в базу данных: модели, AsyncSession, CRUD, связи и join без изменения API.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - sqlalchemy
  - databases
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Разработчик перезапустил сервер поддержки, и все обращения за утро исчезли. Они лежали в словаре внутри процесса. Клиент ссылается на номер `T2`, а API отвечает 404. Для AI Customer Support Assistant v1 это тупик: ассистент не сможет вспомнить, о чём уже спрашивали.

Перенесём заказы и обращения в базу данных. Благодаря слоям из занятия 05 изменится в основном repository, а правила магазина и адреса API останутся прежними. Научимся описывать таблицы классами Python, читать и менять строки через `AsyncSession`, связывать таблицы и собирать данные из двух таблиц одним запросом.

Для занятия возьмём SQLite: база хранится в файле, сервер не нужен. SQLAlchemy скрывает большую часть различий, поэтому при переходе на PostgreSQL в занятии 10 поменяются драйвер и адрес подключения. Изменение структуры таблиц через миграции разберём в занятии 07.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–14  | Models и ORM             |
| 14–22  | Engine и AsyncSession    |
| 22–30  | CRUD                     |
| 30–37  | Relationships            |
| 37–45  | Joins и агрегаты         |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Какой слой из занятия 05 знает, где хранятся данные?
2. Почему repository в памяти создавали один раз на процесс?
3. Что произойдёт, если вызвать async-функцию без `await`?
4. Как `Depends` передаёт service в обработчик?

## Models и таблицы

ORM (Object-Relational Mapping) связывает классы с таблицами. Класс описывает таблицу, экземпляр соответствует строке, атрибут соответствует столбцу. Ты работаешь с объектами Python, а библиотека составляет SQL. Знать SQL всё равно нужно: по запросу проще понять, почему результат неверный или медленный.

Создай папку для примеров и установи зависимости командой `uv add "sqlalchemy[asyncio]" aiosqlite`. Первая библиотека содержит ORM, вторая позволяет обращаться к SQLite из async-кода. Сохрани модели как `models.py`, следующие примеры будут их импортировать.

```python
from sqlalchemy import ForeignKey
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

class Base(DeclarativeBase):
    pass

class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    agents: Mapped[list["Agent"]] = relationship(back_populates="team")

class Agent(Base):
    __tablename__ = "agents"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    email: Mapped[str | None]
    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"))
    team: Mapped[Team] = relationship(back_populates="agents")

if __name__ == "__main__":
    columns = Agent.__table__.c
    print(columns.keys())
    print(columns.name.nullable, columns.email.nullable)
```

```text
['id', 'name', 'email', 'team_id']
False True
```

Общий класс `Base` собирает сведения обо всех таблицах. `Mapped[str]` задаёт обязательный столбец, `Mapped[str | None]` разрешает отсутствие значения. Функция `mapped_column` нужна для дополнительных свойств: первичного ключа, уникальности, внешнего ключа. Имя `"Agent"` в кавычках ссылается на класс, который объявлен ниже.

Атрибутов `agents` и `team` в списке столбцов нет. Это связи, к ним вернёмся позже. Блок после `if __name__ == "__main__"` выполняется только при прямом запуске файла и пропускается при импорте.

В Prisma таблицы описывают в отдельном файле схемы и генерируют клиент. В SQLAlchemy описанием служат сами классы, поэтому отдельной генерации нет. Ближе всего к этому стилю сущности TypeORM с декораторами.

**Типичная ошибка.** Считать ORM-модель и Pydantic-модель одним и тем же. Первая описывает хранение, вторая описывает и проверяет данные на границе API. `Agent(name=5)` не вызовет ошибку при создании объекта. Проверку входа оставь Pydantic.

### ORM и обычный SQL

ORM экономит время на повторяющихся операциях: создать, найти, изменить, связать. Она подставляет параметры, преобразует типы и собирает строки в объекты. Взамен появляется слой, который нужно понимать: один невинный цикл может породить сотню запросов.

Сложный отчёт иногда проще написать на SQL. SQLAlchemy это позволяет через `text()`. Библиотека состоит из двух частей. Core строит запросы из таблиц и столбцов. ORM добавляет поверх него классы, связи и отслеживание изменений. Функция `select()` общая для обеих.

### Ключи, ограничения и индексы

Primary key однозначно определяет строку, он уникален и не бывает пустым. Foreign key хранит ссылку на строку другой таблицы, и база не даёт сослаться на несуществующую. SQLite проверяет внешние ключи только после команды `PRAGMA foreign_keys=ON`, PostgreSQL проверяет всегда. Unique запрещает повторы, обязательность столбца запрещает `NULL`.

Ограничения дублируют часть проверок приложения, и это правильно. Два одновременных запроса могут оба увидеть, что email свободен. Остановить второй способна только база.

Index ускоряет поиск. Без него база просматривает всю таблицу, с ним быстро находит нужные строки, как по алфавитному указателю. Плата за это: место на диске и работа при каждой вставке. Индексируют столбцы, по которым часто ищут, соединяют и сортируют. Первичный ключ и уникальные столбцы получают индекс автоматически. Внешний ключ в PostgreSQL индекса сам не получает, его добавляют через `mapped_column(ForeignKey("teams.id"), index=True)`.

Нормализация означает, что каждый факт хранится один раз. Название команды лежит в `teams`, а сотрудник ссылается на неё по номеру. Переименование меняет одну строку. Иногда данные намеренно повторяют ради скорости чтения, но тогда приложение отвечает за их согласованность.

### На собеседовании: ORM и схема

**What is an ORM?**

> An ORM maps classes to tables and objects to rows. It generates SQL, converts types and tracks changes. The benefits are less boilerplate and safer queries. The cost is that it can hide inefficient SQL, so I check the generated queries for important endpoints.

Ответ без второй половины считается неполным. Почти всегда спрашивают: «Когда ты не стал бы использовать ORM?» Подойдут сложные отчёты, массовая загрузка данных и запросы с особыми возможностями базы.

**What is an index, and why not index every column?**

> An index is a separate data structure that lets the database find rows without scanning the whole table. Every index takes space and slows down writes, because it must be updated too. I add indexes for columns used in filters, joins and sorting, and confirm it with the query plan.

**What is the difference between a primary key and a unique constraint?** Первичный ключ у таблицы один и не допускает `NULL`. Уникальных ограничений может быть несколько, и `NULL` в них обычно разрешён. Вопрос простой, но путаница в нём сразу заметна.

**What is normalization, and when would you denormalize?**

> Normalization stores each fact once, so an update changes one place. I denormalize when reads are frequent and joins are too expensive, for example a stored counter. Then I must keep the copy in sync.

**Would you use an integer or a UUID as a primary key?**

> Integers are small and fast to index, but they reveal the number of records and can be guessed. UUIDs can be generated by the client and are hard to guess, but they take more space. A guessable id is not a security problem if access checks are correct.

Последнее предложение важно. Случайный номер затрудняет перебор, но не заменяет проверку прав.

**When would you write raw SQL instead of using the ORM?**

> For complex reports, window functions or bulk operations, where SQL is clearer or faster. I still pass values as parameters and keep the query inside a repository. For ordinary CRUD the ORM is easier to read and maintain.

**What does nullable mean for your application?** Столбец без значения заставляет проверять `None` во всём коде. Поэтому делай поле обязательным, если у каждой записи значение действительно есть. `NULL` означает «неизвестно», а не ноль и не пустую строку. Сравнение `= NULL` никогда не истинно, для проверки используют `IS NULL`, в SQLAlchemy метод `is_(None)`.

## Engine и AsyncSession

Engine знает адрес базы и управляет подключениями. Он один на приложение. Session ведёт одну единицу работы: запоминает добавленные и изменённые объекты, отправляет запросы и сохраняет результат. Обычно на один HTTP-запрос приходится одна session.

Сохрани следующий код как `db.py`.

```python
import asyncio

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from models import Base, Team

engine = create_async_engine("sqlite+aiosqlite:///:memory:")
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)

async def create_tables() -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

async def main() -> None:
    await create_tables()
    async with SessionLocal() as session:
        team = Team(name="Returns")
        session.add(team)
        print(team.id)
        await session.commit()
        print(team.id)
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())
```

```text
None
1
```

Адрес состоит из типа базы, драйвера и места. Запись `:memory:` создаёт временную базу, которая исчезает вместе с процессом. Для файла пишут `sqlite+aiosqlite:///support.db`. Конструкция `async with` закрывает session после блока, даже если внутри возникла ошибка.

Метод `add` только ставит объект в очередь на сохранение, поэтому номера ещё нет. На `commit` SQLAlchemy отправляет `INSERT`, база выдаёт номер, и он появляется в объекте. Параметр `expire_on_commit=False` оставляет загруженные значения доступными после `commit`. В async-коде без него чтение атрибута после сохранения потребовало бы нового запроса и закончилось ошибкой.

Команда `create_all` создаёт недостающие таблицы, но существующие не меняет. Для учебного проекта этого хватит, в рабочем структуру меняют миграциями.

**Типичная ошибка.** Забыть `await session.commit()`. Внутри той же session запись будет видна, и проверка покажет успех. После закрытия session изменения отменятся, и следующий запрос ничего не найдёт.

### Состояния объекта

Объект проходит несколько состояний. Transient создан в Python, база о нём не знает. Pending добавлен через `add` и ждёт отправки. Persistent связан со строкой и отслеживается session. Detached остался после закрытия session: прочитать загруженные поля можно, а изменения уже никто не сохранит.

```python
import asyncio

from sqlalchemy import inspect

from db import SessionLocal, create_tables, engine
from models import Team

def state(team: Team) -> str:
    info = inspect(team)
    names = ["transient", "pending", "persistent", "detached"]
    return next(name for name in names if getattr(info, name))

async def main() -> None:
    await create_tables()
    team = Team(name="Returns")
    steps = [state(team)]
    async with SessionLocal() as session:
        session.add(team)
        steps.append(state(team))
        await session.flush()
        steps.append(state(team))
        await session.commit()
    steps.append(state(team))
    print(steps)
    await engine.dispose()

asyncio.run(main())
```

```text
['transient', 'pending', 'persistent', 'detached']
```

Метод `flush` отправляет накопленные изменения в базу, но не завершает транзакцию. Session вызывает его сама перед запросами и перед `commit`. Явно он нужен, например, чтобы узнать номер новой строки до сохранения.

### Session в FastAPI

Session не рассчитана на одновременную работу из нескольких задач. Поэтому её не делают глобальной и не передают в `asyncio.gather`. На каждый запрос создают новую, а engine остаётся общим. Удобнее всего это выразить зависимостью с `yield`.

```python
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession

from db import SessionLocal

async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
```

Код до `yield` выполняется перед обработчиком. После запроса `async with` закрывает session, и подключение возвращается в pool. Pool хранит несколько открытых подключений, чтобы не тратить время на новое при каждом запросе. Незакрытые sessions постепенно занимают все подключения, и приложение зависает в ожидании свободного.

### На собеседовании: session

**What is a database session?**

> In SQLAlchemy a session is a workspace for one unit of work. It tracks loaded and new objects, sends SQL through a connection and controls the transaction. I create one session per request and close it when the request ends. It is not safe to share between concurrent tasks.

**What is the difference between an engine and a session?**

> The engine is created once per process and manages the connection pool. A session is short-lived and borrows a connection from the pool when it needs to run SQL.

**What is the difference between flush and commit?**

> Flush sends pending changes to the database inside the current transaction. Commit makes them permanent and visible to others. After a flush I can still roll back.

Последний вопрос популярен, потому что ответ «оба сохраняют» звучит правдоподобно. Приведи пример: после `flush` у объекта уже есть `id`, но при ошибке строка исчезнет.

**Why does an application need a connection pool?**

> Opening a database connection is expensive. A pool keeps several open connections and reuses them. If all are busy, a request waits, so the pool size and transaction length limit throughput.

Частое продолжение: почему нельзя сделать pool из тысячи подключений? Каждое занимает память сервера PostgreSQL, а процессорных ядер от этого больше не станет. Долгие транзакции исчерпывают pool быстрее, чем большое число пользователей.

**Does async make database queries faster?**

> No. A single query takes the same time. Async lets the application serve other requests while it waits, so it improves concurrency, not the speed of one query.

Это популярная ловушка. Связь с занятием 03 прямая: async помогает во время ожидания, а медленный SQL остаётся медленным.

## CRUD через session

Для четырёх операций достаточно нескольких приёмов. Создание: `add`. Чтение по первичному ключу: `get`. Чтение по условию: `select` с `where`. Изменение: обычное присваивание атрибуту. Удаление: `delete`. Последние два вступают в силу после `commit`.

```python
import asyncio

from sqlalchemy import select

from db import SessionLocal, create_tables, engine
from models import Agent, Team

async def main() -> None:
    await create_tables()
    async with SessionLocal() as session:
        session.add(Team(id=1, name="Returns"))
        session.add(Agent(id=1, name="Анна", team_id=1))
        session.add(Agent(id=2, name="Олег", team_id=1))
        await session.commit()

    async with SessionLocal() as session:
        agent = await session.get(Agent, 1)
        if agent is not None:
            agent.email = "anna@shop.test"
        await session.commit()

    async with SessionLocal() as session:
        query = select(Agent).where(Agent.email.is_(None))
        missing = (await session.scalars(query)).all()
        print([agent.name for agent in missing])
        await session.delete(missing[0])
        await session.commit()
        print(await session.get(Agent, 2))
    await engine.dispose()

asyncio.run(main())
```

```text
['Олег']
None
```

Выражение `select(Agent)` ничего не отправляет, это описание запроса. База получает его на `await session.scalars(query)`. Метод `scalars` подходит, когда в строке результата нужен один объект, а `all` собирает их в список. Условия пишут через атрибуты класса: `Agent.team_id == 1` превращается в SQL, а не в `True` или `False`.

Для изменения Анны не понадобился отдельный метод обновления. Session помнит загруженный объект, замечает новое значение и на `commit` отправляет `UPDATE`. В Prisma ты бы явно вызвал `update` с условием и новыми данными.

**Типичная ошибка.** Написать `where(Agent.email is None)`. Оператор `is` переопределить нельзя, Python сразу вычислит `False`, и запрос вернёт пустой список. Для проверки на отсутствие значения используй `is_(None)`.

### Как читать результат

Метод выбирают по форме ответа. `scalars` подходит для объектов или одного столбца, `execute` для нескольких столбцов. Затем решают, сколько строк ожидается.

| Метод           | Ноль строк    | Больше одной |
| --------------- | ------------- | ------------ |
| `all()`         | пустой список | все          |
| `first()`       | `None`        | первая       |
| `one_or_none()` | `None`        | ошибка       |
| `one()`         | ошибка        | ошибка       |

`first` молча скрывает лишние строки. Если email обязан быть уникальным, `one_or_none` честно сообщит о нарушении.

### Параметры вместо строк

SQL injection возникает, когда текст пользователя становится частью команды. SQLAlchemy передаёт значения отдельно от запроса.

```python
from sqlalchemy import select

from models import Agent

name = "x' OR '1'='1"
query = select(Agent.id).where(Agent.name == name).compile()
print(name in str(query), ":name_1" in str(query))
print(query.params["name_1"] == name)
```

```text
False True
True
```

В тексте запроса стоит метка `:name_1`, а опасная строка уходит отдельным параметром и остаётся обычным именем. Защита пропадает, если собрать запрос самому через f-строку и `text()`. Для `text` тоже используй параметры: `text("... WHERE name = :name")`.

### Массовые изменения

Чтобы изменить тысячу строк, загружать их не нужно. Команда `update(Agent).where(...).values(...)` выполняет один запрос на стороне базы. То же делает `delete`. Объекты в памяти при этом могут устареть, поэтому такие операции лучше выполнять отдельно от работы с загруженными объектами.

Большие списки читают страницами через `limit` и `offset` с обязательным `order_by`. Без сортировки порядок строк не гарантирован, и запись может попасть на две страницы сразу.

### На собеседовании: запросы

**How do you prevent SQL injection?**

> I never build SQL by concatenating user input. The ORM and parameterized queries send values separately from the statement, so the database treats them as data. Validation helps, but it does not replace parameters.

**How does SQLAlchemy know what to update?**

> The session tracks loaded objects. When I change an attribute, it marks the object as dirty and generates an UPDATE on flush.

**How would you paginate a large table?**

> Limit and offset with a stable order are fine for small offsets. For deep pages I prefer keyset pagination: I filter by the last seen id, so the database does not skip thousands of rows.

Второй способ пишут как `where(Agent.id > last_id).limit(50)`. Знание причины, по которой большой `offset` медленный, выделит ответ.

**What is the difference between a hard delete and a soft delete?**

> A hard delete removes the row. A soft delete marks it, for example with deleted_at, so it can be restored and audited. The cost is that every query must filter deleted rows, and unique constraints become harder.

При мягком удалении легко забыть условие в одном из запросов. Поэтому фильтр помещают в repository, а не повторяют в каждом service. Личные данные по требованию клиента обычно нужно удалить по-настоящему.

**How do you insert ten thousand rows?**

> I send them in batches with a bulk insert instead of adding and committing objects one by one. One transaction per batch keeps it fast and limits the damage of a failure.

В SQLAlchemy для этого передают список словарей: `await session.execute(insert(Agent), rows)`. Такой способ минует отслеживание каждого объекта.

## Relationships и загрузка связей

Внешний ключ `team_id` хранит номер команды. Связь `team` даёт сам объект, а `team.agents` даёт список сотрудников. Параметр `back_populates` сообщает, что это две стороны одной связи. В базе данных при этом существует только столбец `team_id`.

```python
import asyncio

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from db import SessionLocal, create_tables, engine
from models import Agent, Team

async def main() -> None:
    await create_tables()
    async with SessionLocal() as session:
        team = Team(name="Returns", agents=[Agent(name="Анна")])
        team.agents.append(Agent(name="Олег"))
        session.add(team)
        await session.commit()

    async with SessionLocal() as session:
        query = select(Team).options(selectinload(Team.agents))
        for team in await session.scalars(query):
            names = [agent.name for agent in team.agents]
            print(team.name, names, team.agents[0].team_id)
    await engine.dispose()

asyncio.run(main())
```

```text
Returns ['Анна', 'Олег'] 1
```

Мы добавили в session только команду, но сотрудники тоже сохранились. SQLAlchemy прошла по связи и сама проставила `team_id`. При чтении `selectinload` просит заранее загрузить сотрудников для всех найденных команд.

**Типичная ошибка.** Убрать `selectinload` и обратиться к `team.agents`. В синхронном коде SQLAlchemy незаметно отправила бы ещё один запрос. В async-коде для запроса нужен `await`, а у чтения атрибута его нет, поэтому программа упадёт с ошибкой, в тексте которой есть `MissingGreenlet`. Увидел это имя, проверь, какую связь ты забыл загрузить.

### Виды связей

One-to-many: у команды много сотрудников, внешний ключ лежит на стороне «много». Many-to-one описывает ту же связь с другой стороны. One-to-one получается, если внешний ключ сделать уникальным. Many-to-many требует промежуточной таблицы с двумя внешними ключами. Например, у обращения несколько меток, а у метки много обращений.

Если у связи есть собственные данные, скажем, кто и когда поставил метку, промежуточную таблицу описывают отдельным классом.

### Проблема N+1

Представь список из ста команд, для каждой показывают сотрудников. Один запрос получает команды, затем ещё сто получают сотрудников. Это N+1: код выглядит безобидно, на десяти строках работает быстро, а на рабочих данных тормозит.

Решение: загрузить связи заранее. `selectinload` выполняет второй запрос сразу для всех найденных команд и подходит для списков. `joinedload` добавляет соединение в основной запрос и удобен для связи с одним объектом, например команды у сотрудника. Если применить его к списку, строки команды повторятся для каждого сотрудника.

Обнаружить проблему помогает `create_async_engine(..., echo=True)`: он печатает каждый запрос. Глубокая оптимизация останется для Advanced, но определение N+1 и способ исправления спрашивают уже на среднем уровне.

### На собеседовании: связи

**What is the N+1 query problem?**

> It happens when I load a list with one query and then run one more query per item to load related data. With a hundred items that is a hundred and one queries. I fix it with eager loading, for example selectinload for collections, and I check the SQL log to confirm.

**What is the difference between lazy and eager loading?**

> Lazy loading fetches related data on first access. Eager loading fetches it together with the main query. In async SQLAlchemy implicit lazy loading fails, so I choose eager loading explicitly.

Упоминание async-особенности показывает практический опыт.

**How do you model a many-to-many relationship?** Назови промежуточную таблицу с двумя внешними ключами и общим первичным ключом из них. Составной ключ заодно не даёт добавить одну пару дважды.

### Удаление связанных строк

Что случится с сотрудниками при удалении команды? Вариантов три: запретить удаление, обнулить ссылку или удалить их вместе с командой. По умолчанию SQLAlchemy попробует обнулить `team_id`, и для обязательного столбца это закончится ошибкой.

Каскад включают на двух уровнях. `relationship(cascade="all, delete-orphan")` поручает удаление ORM. `ForeignKey(..., ondelete="CASCADE")` поручает его базе, и оно сработает даже для запроса в обход приложения. Каскад уместен для частей целого, например строк заказа. Обращения клиента при удалении заказа лучше сохранить.

**What does cascade delete mean, and what is the risk?**

> Deleting a parent also deletes its children. It keeps the data consistent, but one mistake can remove much more than expected. I use it only when children have no meaning without the parent.

## Joins и данные из двух таблиц

Связь удобна, когда нужны объекты целиком. Для отчёта часто хватает нескольких столбцов из разных таблиц. Тогда перечисли их в `select` и соедини таблицы через `join`.

```python
import asyncio

from sqlalchemy import select

from db import SessionLocal, create_tables, engine
from models import Agent, Team

async def main() -> None:
    await create_tables()
    async with SessionLocal() as session:
        session.add(Team(name="Returns", agents=[Agent(name="Анна")]))
        session.add(Team(name="Delivery"))
        await session.commit()

        inner = select(Team.name, Agent.name).join(Team.agents)
        print((await session.execute(inner)).all())

        outer = select(Team.name, Agent.name).outerjoin(Team.agents)
        rows = await session.execute(outer.order_by(Team.name))
        for team, agent in rows:
            print(team, agent)
    await engine.dispose()

asyncio.run(main())
```

```text
[('Returns', 'Анна')]
Delivery None
Returns Анна
```

Условие соединения писать не пришлось: SQLAlchemy взяла его из связи `Team.agents`. Обычный `join` оставляет только пары, поэтому команда без сотрудников пропала. `outerjoin` сохраняет все команды и ставит `None` там, где пары нет. Для нескольких столбцов вместо `scalars` вызывают `execute`, и каждая строка распаковывается в переменные.

**Типичная ошибка.** Построить отчёт на `join` и потерять строки без пары. Менеджер спросит, почему в списке нет новой команды, а запрос отработал без ошибок. Сначала реши, нужны ли в отчёте записи без связи.

### Агрегаты

Для подсчётов не нужно загружать строки в Python. Функция `func.count` считает на стороне базы, `group_by` делит строки на группы, `having` отбирает группы.

```python
import asyncio

from sqlalchemy import func, select

from db import SessionLocal, create_tables, engine
from models import Agent, Team

async def main() -> None:
    await create_tables()
    async with SessionLocal() as session:
        people = [Agent(name="Анна"), Agent(name="Олег")]
        session.add(Team(name="Returns", agents=people))
        session.add(Team(name="Delivery"))
        await session.commit()

        size = func.count(Agent.id)
        query = (
            select(Team.name, size)
            .outerjoin(Team.agents)
            .group_by(Team.id)
            .order_by(size)
        )
        print((await session.execute(query)).all())
        print((await session.execute(query.having(size > 1))).all())
    await engine.dispose()

asyncio.run(main())
```

```text
[('Delivery', 0), ('Returns', 2)]
[('Returns', 2)]
```

Считали именно `Agent.id`, а не строки. `count` пропускает `NULL`, поэтому у команды без сотрудников получился ноль. Подсчёт всех строк дал бы единицу: `outerjoin` оставил для неё строку с пустыми полями.

`where` отбирает строки до группировки, `having` отбирает группы после неё. Поэтому условие на количество нельзя поместить в `where`.

Соединение с таблицей «много» размножает строки: команда с двумя сотрудниками встретится дважды. Если после такого `join` сложить бюджеты команд, сумма удвоится. Проверяй, что означает одна строка результата.

### На собеседовании: joins

**What is the difference between an inner join and a left join?**

> An inner join returns only rows that match in both tables. A left join keeps every row from the left table and fills missing columns with NULL. For a report of all teams I use a left join, otherwise empty teams disappear.

Частая ловушка: условие на правую таблицу в `where` после left join. Оно отбросит строки с `NULL` и превратит запрос в inner join. Такое условие переносят в `ON`.

**What is the difference between WHERE and HAVING?**

> WHERE filters rows before grouping. HAVING filters groups after aggregation.

**A query is slow. What do you do?**

> First I find the actual SQL and look at the plan with EXPLAIN ANALYZE. Then I check for missing indexes, N+1 patterns and columns I do not need. I measure again after each change.

Порядок «измерить, изменить, измерить» важнее любого отдельного приёма. Ответ «добавлю индекс» без диагностики считают слабым.

### Как рассказать о работе с базой

> In my support assistant I moved tickets from memory to a relational database. I described orders and tickets as SQLAlchemy models with a foreign key, and one session per request comes from a dependency. The report uses a single query with a join. Because the storage was behind a repository, the business rules and the API did not change. The next step was migrations, because create_all cannot change existing tables.

Рассказ занимает меньше минуты и сам подводит к вопросам, на которые у тебя есть ответы: session, join, миграции.

## Практика

За 10 минут замени repository в памяти на базу данных. Ответы `POST /tickets` не меняются. Заказы те же: 41 `paid`, 42 `cancelled`, 43 `shipped`.

1. За четыре минуты опиши `Order` и `Ticket` в `models.py` и создай `database.py` по образцу `db.py` с функцией `get_session`. Адрес `sqlite+aiosqlite:///support.db` возьми из настройки `database_url` класса `Settings` с префиксом `SUPPORT_`. В `init_db.py` создай таблицы и добавь недостающие заказы.
2. За четыре минуты перепиши repository на `AsyncSession` и добавь `await` в service и обработчик. Repository теперь создаётся на каждый запрос.
3. За две минуты добавь `GET /report`: список объектов с `id` обращения и `order_status`, один запрос с `join`.

Добавь в конец `check.py` внутри блока `with` вывод отчёта.

```python
    for row in client.get("/report").json():
        print(row["id"], row["order_status"])
```

После `init_db.py` проверка на пустой базе выведет прежние пять строк и отчёт.

```text
201 manual
404 Order not found
201 auto
201 auto
409 Too many tickets
T1 cancelled
T2 paid
T3 paid
```

Запусти `check.py` ещё раз. Для заказа 41 сразу придёт 409: данные пережили перезапуск. Номер из количества записей при одновременных запросах может повториться, и второй запрос упадёт на первичном ключе. Обработку такой ошибки разберём в занятии 07.

## Что нужно уметь после занятия

- Описать таблицы и связь между ними классами SQLAlchemy.
- Объяснить разницу между engine и session.
- Создать, найти, изменить и удалить запись через `AsyncSession`.
- Загрузить связанные объекты до обращения к ним.
- Выбрать между `join` и `outerjoin` для отчёта.
- Заменить repository, сохранив правила и ответы API.

## Контрольные вопросы

1. What is an ORM?
2. What is a database session?
3. What is the difference between flush and commit?
4. What is the N+1 query problem and how do you fix it?
5. Why does accessing an unloaded relationship fail in async code?
6. What is the difference between an inner join and a left join?
7. Why not add an index to every column?
