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
| 05–11  | Models                   |
| 11–17  | Engine и AsyncSession    |
| 17–24  | CRUD                     |
| 24–30  | Relationships            |
| 30–35  | Joins                    |
| 35–55  | Самостоятельная практика |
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

## Практика

За 20 минут замени repository в памяти из занятия 05 на базу данных. Правила магазина и ответы существующих адресов не меняются.

Session в FastAPI создают в функции-зависимости с `yield`. Код до `yield` выполняется перед обработчиком, значение попадает в него, а код после `yield` закрывает session, когда запрос обработан.

```python
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession

from database import SessionLocal

async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
```

Входные данные: заказы 41 `paid`, 42 `cancelled`, 43 `shipped`. Обращений в начале нет.

1. За четыре минуты опиши в `models.py` таблицы `orders` и `tickets`. У обращения строковый первичный ключ, внешний ключ на заказ, `text` и `queue`. Свяжи таблицы в обе стороны.
2. За четыре минуты создай `database.py` с engine, `SessionLocal` и `get_session`. Адрес возьми из настройки `database_url`, по умолчанию `sqlite+aiosqlite:///support.db`. В отдельном `init_db.py` создай таблицы и добавь недостающие заказы. Повторный запуск не должен падать.
3. За семь минут перепиши repository: он получает `AsyncSession` в конструкторе, методы становятся async. Добавь `await` в service и обработчики. Теперь repository можно создавать на каждый запрос, ведь данные живут в базе.
4. За пять минут добавь адрес `GET /report`. Он возвращает номер каждого обращения и статус его заказа по порядку номеров. Собери ответ одним запросом с `join`.

Добавь в конец `check.py`, внутри блока `with`, строку для отчёта.

```python
    for row in client.get("/report").json():
        print(row["id"], row["order_status"])
```

Запусти `uv run python init_db.py`, затем `uv run python check.py`. Ожидаемый вывод на пустой базе.

```text
201 auto
201 manual
404 Order not found
201 auto
409 Too many tickets
42
404
T1 paid
T2 cancelled
T3 paid
```

Запусти `check.py` второй раз, не удаляя файл базы. Первая строка сменится на `409 Too many tickets`: лимит заказа 41 исчерпан ещё в прошлом запуске. Заказ 42 примет второе обращение, и в отчёте появится `T4 cancelled`. Так видно, что данные пережили перезапуск. Чтобы начать заново, удали `support.db` и повтори `init_db.py`.

Номер обращения мы по-прежнему получаем из количества записей. Два одновременных запроса могут получить одинаковый номер, и второй упадёт на первичном ключе. Как защититься от этого, разберём в теме транзакций.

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
3. What is the difference between an engine and a session?
4. What happens if you forget to commit?
5. Why does accessing an unloaded relationship fail in async code?
6. What is the difference between an inner join and an outer join?
7. Why do we keep ORM models separate from Pydantic models?
