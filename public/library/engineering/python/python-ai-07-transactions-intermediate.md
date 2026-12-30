---
id: python-ai-07-transactions-intermediate
title: '07. Transactions — Intermediate'
description: 'Как сохранять связанные изменения целиком, отменять их при ошибке и менять структуру базы через миграции Alembic.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - databases
  - alembic
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Магазин начисляет клиенту 30 бонусов из фонда компенсаций. Программа прибавила бонусы клиенту, затем упала, не успев списать их с фонда. Бонусы появились из воздуха, и по таблице уже не понять, где правда. Такие операции состоят из нескольких изменений, которые имеют смысл только вместе.

Вторая проблема возникает при развитии проекта. Команда `create_all` из занятия 06 не меняет существующие таблицы. Когда обращениям AI Customer Support Assistant v1 понадобится приоритет, просто удалить базу и создать её заново уже нельзя: в ней данные клиентов.

Научимся объединять изменения в транзакцию, отменять их при ошибке и менять структуру базы через миграции. В практике каждое обращение получит запись в журнале, а старые обращения переживут добавление нового столбца.

## Распределение времени

| Минуты | Тема                       |
| ------ | -------------------------- |
| 00–05  | Active Recall              |
| 05–13  | Transaction и commit       |
| 13–20  | Rollback                   |
| 20–28  | Alembic и первая миграция  |
| 28–35  | Миграция таблицы с данными |
| 35–55  | Самостоятельная практика   |
| 55–60  | Контрольные вопросы        |

## Active Recall

1. Что случится с новой записью, если закрыть session без `commit`?
2. Чем engine отличается от session?
3. Почему `create_all` не подходит для изменения существующей таблицы?
4. Где в приложении из занятия 05 принимают решение, что ответить клиенту при ошибке?

## Transaction и commit

Транзакция объединяет несколько изменений в одну операцию. База сохраняет либо все изменения, либо ни одного. Граница успеха проходит по `commit`: до него результат видит только сама транзакция, после него он становится общим и переживает перезапуск.

В SQLAlchemy session начинает транзакцию сама при первом запросе. Подготовим пример с бонусными счетами. Установи `uv add "sqlalchemy[asyncio]" aiosqlite alembic` и сохрани код как `bonus.py`.

```python
from sqlalchemy import CheckConstraint, select
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase):
    pass

class Account(Base):
    __tablename__ = "accounts"
    __table_args__ = (CheckConstraint("points >= 0", name="points_positive"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    owner: Mapped[str]
    points: Mapped[int]

engine = create_async_engine("sqlite+aiosqlite:///bonus.db")
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)

async def setup() -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
        await connection.run_sync(Base.metadata.create_all)
    async with SessionLocal() as session:
        session.add(Account(id=1, owner="shop", points=100))
        session.add(Account(id=2, owner="anna", points=0))
        await session.commit()

async def transfer(session: AsyncSession, amount: int) -> None:
    shop = await session.get_one(Account, 1)
    anna = await session.get_one(Account, 2)
    anna.points += amount
    shop.points -= amount
    await session.flush()

async def show(label: str) -> None:
    async with SessionLocal() as session:
        accounts = await session.scalars(select(Account).order_by(Account.id))
        print(label, [account.points for account in accounts])
```

`CheckConstraint` просит базу отклонять отрицательный баланс. Метод `get_one` похож на `get`, но при отсутствии строки вызывает ошибку, а не возвращает `None`. Функция `show` каждый раз открывает отдельную session, поэтому показывает состояние глазами другого клиента.

```python
import asyncio

from bonus import SessionLocal, engine, setup, show, transfer

async def main() -> None:
    await setup()
    async with SessionLocal() as session:
        await transfer(session, 30)
        await show("before commit")
        await session.commit()
        await show("after commit")
    await engine.dispose()

asyncio.run(main())
```

```text
before commit [100, 0]
after commit [70, 30]
```

Метод `flush` отправляет изменения в базу, но транзакцию не завершает. Поэтому другая session ещё видит прежние числа. После `commit` оба счёта меняются одновременно, промежуточного состояния никто не увидел.

В Prisma ту же роль играет `$transaction`. Разница в значении по умолчанию: там каждый вызов сохраняется сам, а группу нужно объявить. В SQLAlchemy группа есть всегда, и завершаешь её ты.

**Типичная ошибка.** Вызвать `commit` после каждого изменения. Между двумя вызовами программа может упасть, и останется половина перевода. Делай один `commit` там, где операция закончена целиком.

## Rollback и обработка ошибки

Если внутри транзакции что-то пошло не так, `rollback` отменяет все её изменения. Попробуем перевести больше, чем есть в фонде.

```python
import asyncio

from sqlalchemy.exc import IntegrityError

from bonus import SessionLocal, engine, setup, show, transfer

async def main() -> None:
    await setup()
    async with SessionLocal() as session:
        try:
            await transfer(session, 500)
            await session.commit()
        except IntegrityError:
            await session.rollback()
            print("rejected")
    await show("after rollback")

    try:
        async with SessionLocal.begin() as session:
            await transfer(session, 20)
            raise RuntimeError("something else failed")
    except RuntimeError as error:
        print(error)
    await show("after error")

    async with SessionLocal.begin() as session:
        await transfer(session, 20)
    await show("after success")
    await engine.dispose()

asyncio.run(main())
```

```text
rejected
after rollback [100, 0]
something else failed
after error [100, 0]
after success [80, 20]
```

В первом случае база отклонила отрицательный баланс и сообщила об этом через `IntegrityError`. Такую же ошибку дают повтор первичного ключа и нарушение уникальности. После `rollback` пропало и начисление Анне, хотя само по себе оно ничего не нарушало.

Во втором случае использована короткая запись. `SessionLocal.begin()` открывает session вместе с транзакцией. Блок завершился без ошибки, значит, будет `commit`. Вышло исключение, значит, будет `rollback`, а исключение пойдёт дальше. Явные `commit` и `rollback` здесь не нужны.

**Типичная ошибка.** Поймать `IntegrityError`, забыть `rollback` и продолжить работу с той же session. Следующий запрос упадёт с `PendingRollbackError`, а сообщение укажет уже на другое место кода.

Помни и о границах. Транзакция отменяет только изменения в базе. Отправленное письмо или вызов чужого API она не вернёт, поэтому такие действия выполняют после успешного `commit`.

## Alembic и первая миграция

Миграция описывает один шаг изменения структуры базы. Файлы миграций лежат в git вместе с кодом, поэтому на любой машине таблицы можно довести до нужной версии одними и теми же шагами. Для SQLAlchemy этим занимается Alembic.

Удали `bonus.db`: теперь таблицы создаст миграция. Подготовь Alembic в той же папке.

```bash
uv run alembic init -t async migrations
```

Появятся файл `alembic.ini` и папка `migrations`. В `alembic.ini` замени адрес базы.

```ini
sqlalchemy.url = sqlite+aiosqlite:///bonus.db
```

В `migrations/env.py` найди `target_metadata = None` и покажи Alembic свои модели.

```python
from bonus import Base

target_metadata = Base.metadata
```

Теперь создай миграцию и примени её.

```bash
uv run alembic revision --autogenerate --rev-id 0001 -m "create accounts"
uv run alembic upgrade head
uv run alembic current
```

Последняя команда среди служебных строк выведет текущую версию базы.

```text
0001 (head)
```

С флагом `--autogenerate` Alembic сравнивает модели с базой и записывает разницу в `migrations/versions`. В файле две функции: `upgrade` создаёт таблицу, `downgrade` удаляет её. Без `--rev-id` версия получит случайный номер, для рабочего проекта это нормально. Слово `head` означает последнюю миграцию. Номер применённой версии база хранит в служебной таблице `alembic_version`.

Команда `prisma migrate dev` работает похоже, но пишет SQL. В Alembic миграция состоит из вызовов Python, а откат описывают рядом.

**Типичная ошибка.** Применить созданный файл, не открыв его. Alembic видит только разницу между моделями и базой. Переименование столбца он воспримет как удаление старого и создание нового, и данные пропадут. Читай каждую миграцию перед запуском.

## Миграция таблицы с данными

На пустой базе работает почти любая миграция. Проверка начинается, когда в таблице есть строки. Пусть у счёта появится уровень клиента.

```python
    level: Mapped[str]
```

Столбец обязательный, но что записать в уже существующие строки? База этого не знает и отклонит миграцию. SQLite ответит `Cannot add a NOT NULL column with default value NULL`. Задай значение, которое подставит сама база.

```python
    level: Mapped[str] = mapped_column(server_default="basic")
```

```bash
uv run alembic revision --autogenerate --rev-id 0002 -m "add account level"
uv run alembic upgrade head
uv run alembic history
```

```text
0001 -> 0002 (head), add account level
<base> -> 0001, create accounts
```

Параметр `server_default` попадает в описание таблицы, поэтому старые строки получат `basic`. Обычный `default` из `mapped_column` сработал бы только для объектов, которые создаёт Python, и миграции не помог бы. История читается снизу вверх: каждая миграция знает предыдущую.

Проверь и обратный путь: `uv run alembic downgrade -1` откатывает один шаг, `upgrade head` возвращает его. Откат удалит столбец вместе со значениями, поэтому в рабочей базе перед ним нужна резервная копия.

**Типичная ошибка.** Изменить миграцию, которую уже применили на другой машине. Там база помнит номер `0002` и второй раз файл не запустит. Структуры разойдутся без единого сообщения. Для исправления создай следующую миграцию.

## Практика

За 20 минут переведи `support-assistant` на миграции и сохраняй обращение вместе с записью в журнале. Отправная точка: проект с базой данных из занятия 06.

1. За шесть минут подготовь Alembic. Удали `support.db`. В `migrations/env.py` подключи свой `Base` и возьми адрес из настроек, чтобы он хранился в одном месте. Для этого перед `target_metadata` вызови `config.set_main_option("sqlalchemy.url", get_settings().database_url)`. Создай миграцию `0001` с таблицами заказов и обращений. Убери `create_all` из `init_db.py`: теперь он только добавляет заказы.
2. За две минуты примени миграцию, запусти `init_db.py` и `check.py`. В базе появятся обращения T1–T3. Они нужны для следующего шага.
3. За шесть минут добавь обращению обязательное поле `priority` со значением `normal` для старых строк. Создай таблицу `ticket_events`: `id`, `ticket_id` с внешним ключом, `kind`. В моделях назови её `TicketEvent`. Подготовь миграцию `0002`, прочитай её и примени, не удаляя базу.
4. За шесть минут измени метод `add` в repository. Он добавляет обращение и событие с `kind="created"` в одной транзакции. При `IntegrityError` отмени изменения и вызови своё исключение `DuplicateTicket`, объявленное в `repository.py`.

Сохрани проверку как `check_tx.py`. Если твои имена отличаются, поправь импорт.

```python
import asyncio

from sqlalchemy import select

from database import SessionLocal, engine
from models import Ticket, TicketEvent
from repository import DuplicateTicket, SupportRepository

async def save(text: str) -> None:
    async with SessionLocal() as session:
        ticket = Ticket(id="X1", order_id=43, text=text, queue="auto")
        try:
            await SupportRepository(session).add(ticket)
            print("saved")
        except DuplicateTicket:
            print("duplicate")

async def main() -> None:
    await save("Нужен трек")
    await save("Повтор")
    async with SessionLocal() as session:
        old = await session.get_one(Ticket, "T1")
        new = await session.get_one(Ticket, "X1")
        print(old.priority, new.priority, new.text)
        query = select(TicketEvent.kind).where(TicketEvent.ticket_id == "X1")
        print((await session.scalars(query)).all())
    await engine.dispose()

asyncio.run(main())
```

Ожидаемый вывод первого запуска.

```text
saved
duplicate
normal normal Нужен трек
['created']
```

Событие одно, хотя попыток было две: вторая отменилась целиком. Обращение T1 создано до появления столбца и получило `normal`. При повторном запуске обе попытки дадут `duplicate`.

Теперь на время поставь `commit` между добавлением обращения и события, а перед событием вызови `raise RuntimeError`. В `check_tx.py` замени X1 на X2 и запусти файл дважды. Первый запуск упадёт, а второй сообщит о дубликатах и покажет пустой список событий: обращение сохранилось без записи в журнале. Верни один `commit` и объясни, почему прежний вариант этого не допускал.

## Что нужно уметь после занятия

- Объяснить, какие изменения должны попасть в одну транзакцию.
- Отличить `flush` от `commit`.
- Отменить транзакцию при ошибке и продолжить работу с session.
- Создать, прочитать, применить и откатить миграцию.
- Добавить обязательный столбец в таблицу, где уже есть строки.
- Объяснить, чем миграции лучше `create_all`.

## Контрольные вопросы

1. What is a database transaction?
2. What is a database migration?
3. What is the difference between flush and commit?
4. What happens to earlier changes when a transaction is rolled back?
5. Why should you review an autogenerated migration?
6. How do you add a required column to a table that already has rows?
7. Why should an applied migration not be edited?
