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

Научимся объединять изменения в транзакцию, отменять их при ошибке и менять структуру базы через миграции. В практике каждое обращение получит запись в журнале, а таблицы проекта начнёт создавать миграция.

## Распределение времени

| Минуты | Тема                       |
| ------ | -------------------------- |
| 00–05  | Active Recall              |
| 05–14  | Transaction и commit       |
| 14–22  | Rollback                   |
| 22–29  | Одновременные изменения    |
| 29–37  | Alembic и первая миграция  |
| 37–45  | Миграция таблицы с данными |
| 45–55  | Самостоятельная практика   |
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

### ACID

Свойства транзакций описывают четырьмя буквами.

| Свойство    | Смысл                                        | В примере с бонусами                     |
| ----------- | -------------------------------------------- | ---------------------------------------- |
| Atomicity   | всё или ничего                               | нет начисления без списания              |
| Consistency | ограничения соблюдены                        | баланс фонда не уходит в минус           |
| Isolation   | параллельные транзакции не мешают друг другу | другой клиент не видит половину перевода |
| Durability  | сохранённое не теряется                      | после `commit` перевод переживёт сбой    |

Atomicity и durability база обеспечивает сама. Consistency требует твоего участия: базе нужно сообщить правила через ограничения. Isolation бывает разной строгости, её уровни разбираются на Advanced.

Durability держится на журнале. База сначала записывает изменение в журнал на диске и только потом подтверждает `commit`. После сбоя она восстанавливает состояние по журналу.

### Где проходит граница

Транзакция должна совпадать с одним действием пользователя: создать обращение вместе с записью журнала, перевести бонусы, оформить заказ со всеми позициями. Если граница уже, возможны половинчатые состояния. Если шире, растёт цена: дольше держатся блокировки, при ошибке отменяется лишнее.

Вызов внешнего сервиса внутри транзакции особенно опасен. Модель отвечает десять секунд, и всё это время подключение занято, а изменённые строки могут быть заблокированы. Порядок обычно такой: прочитать данные, завершить транзакцию, вызвать сервис, открыть новую транзакцию для результата.

Чтение тоже идёт внутри транзакции. Поэтому session, которая только читает, нужно закрывать: открытая и забытая транзакция мешает базе убирать старые версии строк.

### На собеседовании: транзакции

**What is a database transaction?**

> A transaction groups several operations into one unit. Either all of them are committed or none of them are. For example, when I move bonus points, the debit and the credit must succeed together. If anything fails, I roll back and the data stays consistent.

**What does ACID stand for?**

> Atomicity: all or nothing. Consistency: constraints hold before and after. Isolation: concurrent transactions do not see each other's partial work. Durability: committed data survives a crash.

Определения знают почти все. Отличает кандидата пример к каждой букве. Подготовь один сценарий и проведи его через все четыре свойства.

**Where do you put the transaction boundary in your application?**

> Around one business operation, usually in the service or in a unit of work per request. Repositories do not commit on their own, otherwise two calls cannot be atomic. I also keep network calls outside the transaction.

**Do you need a transaction for a single UPDATE?** Одна команда и так атомарна: база выполнит её целиком или не выполнит. Явная транзакция нужна, когда команд несколько или решение зависит от прочитанных данных.

**What is autocommit?**

> In autocommit mode every statement is its own transaction. It is fine for a single statement, but several related changes would not be atomic. SQLAlchemy does not use it by default: I commit explicitly.

**Can a read-only operation need a transaction?**

> Yes, when several queries must describe the same moment. With a suitable isolation level both queries of a report see one snapshot, so the totals match the details.

Пример: отчёт сначала считает обращения, затем выводит список. Между запросами появилось новое, и сумма перестала совпадать со списком.

**Why are long transactions a problem?**

> They hold a connection and may hold row locks, so other requests wait. In PostgreSQL they also prevent cleanup of old row versions. I keep transactions short and do slow work, such as an LLM call, outside of them.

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

### Частичная отмена

Иногда ошибка одного шага не должна отменять остальные. Savepoint ставит метку внутри транзакции, к которой можно вернуться. В SQLAlchemy его создаёт `begin_nested`.

```python
import asyncio

from sqlalchemy.exc import IntegrityError

from bonus import Account, SessionLocal, engine, setup, show

async def main() -> None:
    await setup()
    async with SessionLocal.begin() as session:
        session.add(Account(id=3, owner="oleg", points=10))
        await session.flush()
        try:
            async with session.begin_nested():
                session.add(Account(id=4, owner="ira", points=-5))
        except IntegrityError:
            print("skip ira")
    await show("saved")
    await engine.dispose()

asyncio.run(main())
```

```text
skip ira
saved [100, 0, 10]
```

Счёт Иры нарушил ограничение и был отменён, а счёт Олега сохранился. Приём полезен при загрузке партии, где плохая строка не должна испортить хорошие.

### Как разобрать ошибку

`IntegrityError` сообщает о нарушении ограничения, но причин у него несколько: занятый номер, повтор email, отсутствующая ссылка. Не показывай клиенту текст базы: он раскрывает структуру таблиц. Переведи ошибку в понятную причину, например «email уже занят», а исходный текст запиши в журнал.

Предварительная проверка «есть ли такой email» улучшает сообщение, но не заменяет ограничение. Между проверкой и вставкой другой запрос успеет занять адрес. Надёжная схема: вставить и обработать `IntegrityError`.

Некоторые ошибки временные: потеряна связь, база выбрала транзакцию жертвой deadlock. Такую операцию можно повторить, но целиком, с начала транзакции. Повторять только последний запрос нельзя, потому что предыдущие изменения уже отменены.

### На собеседовании: rollback

**What happens to earlier changes when a transaction is rolled back?**

> All changes made in that transaction are discarded, including those already flushed. Things outside the database, like a sent email or an API call, are not undone. That is why I trigger side effects after the commit.

**What is a savepoint?**

> A named point inside a transaction. I can roll back to it without losing the work done before it. It is useful when one item in a batch may fail.

**How would you send an email only if the order was saved?** Сначала `commit`, затем отправка. Дальше спросят: а если программа упала между ними? Письмо потеряется. Надёжный вариант записывает задание на отправку в ту же базу той же транзакцией, а отдельный процесс его выполняет. Приём называется transactional outbox и разбирается на Advanced, но назвать его полезно уже сейчас.

**How do you handle a unique constraint violation in an API?**

> I catch IntegrityError, roll back, and raise a domain error. The route maps it to 409 with a clear message. I do not rely only on a check before the insert, because two requests can pass it at the same time.

Здесь сходятся три занятия: ограничение в базе, исключение service и код ответа в route. Проговори эту цепочку вслух.

## Одновременные изменения

Два оператора одновременно списывают по 60 бонусов из фонда, где лежит 100. Каждый запрос прочитал 100, решил, что средств хватает, и записал 40. Списано 120, а баланс показывает 40. Это lost update: вторая запись затёрла первую. Транзакция сама по себе от этого не спасает, потому что обе завершились успешно.

Причина в схеме «прочитать в Python, посчитать, записать». Простое решение: поручить расчёт базе и проверить условие в той же команде.

```python
import asyncio

from sqlalchemy import update

from bonus import Account, SessionLocal, engine, setup, show

async def spend(amount: int) -> bool:
    async with SessionLocal.begin() as session:
        query = (
            update(Account)
            .where(Account.id == 1, Account.points >= amount)
            .values(points=Account.points - amount)
            .returning(Account.points)
        )
        return await session.scalar(query) is not None

async def main() -> None:
    await setup()
    print(await spend(60))
    print(await spend(60))
    await show("balance")
    await engine.dispose()

asyncio.run(main())
```

```text
True
False
balance [40, 0]
```

Условие и изменение выполняются одной командой. Второй запрос не нашёл строку с достаточным балансом, ничего не изменил и вернул `None`. `returning` просит базу сразу отдать новое значение.

Есть и другие способы. Пессимистическая блокировка `select(...).with_for_update()` не пускает остальных к строке до конца транзакции. Оптимистическая хранит номер версии: запись проходит, только если версия не изменилась с момента чтения. Первый вариант подходит при частых столкновениях, второй при редких.

Deadlock возникает, когда две транзакции ждут друг друга: первая держит счёт 1 и хочет счёт 2, вторая наоборот. База обнаружит это и отменит одну из них. Риск снижают одинаковым порядком изменений, например всегда по возрастанию `id`, и короткими транзакциями.

**Типичная ошибка.** Считать, что защита нужна только «большим» системам. Двойной клик по кнопке уже создаёт два параллельных запроса.

### На собеседовании: конкурентность

**Two requests update the same balance. What can go wrong?**

> Both may read the same value and the second write overwrites the first one. That is a lost update. I avoid it with an atomic UPDATE that contains the condition, or with a row lock, or with a version column.

**What is the difference between optimistic and pessimistic locking?**

> Pessimistic locking blocks the row before changing it, so others wait. Optimistic locking does not block: it checks a version on write and retries on conflict. I prefer optimistic locking when conflicts are rare.

**What is a deadlock and how do you reduce the risk?**

> Two transactions hold locks and wait for each other. The database aborts one of them. I keep transactions short, update rows in a consistent order and retry the aborted transaction.

Для среднего уровня достаточно объяснить сценарий и одно решение. Уровни изоляции и устройство блокировок остаются для второго прохода.

### Повторный запрос клиента

Связь оборвалась, клиент не получил ответ и отправил запрос ещё раз. Обе транзакции корректны, но бонусы начислены дважды. Атомарность тут не поможет: для базы это две разные операции.

Решение: клиент передаёт уникальный ключ операции, а сервер сохраняет его в таблице с уникальным ограничением той же транзакцией. Повтор нарушит ограничение, и сервер вернёт прежний результат. Такой ключ называют idempotency key.

**How do you make a payment endpoint safe to retry?**

> The client sends an idempotency key. I store it with a unique constraint in the same transaction as the payment. If the key already exists, I return the saved result instead of charging again.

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

### Что хранит миграция

Каждый файл знает свой номер `revision` и номер предыдущей `down_revision`. Вместе они образуют цепочку. При `upgrade head` Alembic смотрит на номер в таблице `alembic_version` и выполняет недостающие шаги по порядку.

Если два разработчика создали миграции от одной и той же предыдущей, у цепочки появятся два конца. Alembic сообщит о нескольких heads. Команда `alembic merge heads` создаёт миграцию, которая их соединяет. Перед этим проверь, не меняют ли они один и тот же столбец.

Автоматическое сравнение видит таблицы, столбцы, ограничения и индексы. Смысл изменений оно не понимает. Перенос данных из одного столбца в другой нужно написать самому через `op.execute`.

Команда `alembic check` завершится ошибкой, если модели отличаются от последней миграции. Её удобно добавить в автоматическую проверку: забытая миграция обнаружится до публикации.

### На собеседовании: миграции

**What is a database migration?**

> A versioned change of the database schema, stored in the repository together with the code. Migrations run in order, so every environment ends up with the same structure. In Python I use Alembic with SQLAlchemy.

**Why not just call create_all?**

> It creates missing tables but does not alter existing ones. It also keeps no history. With migrations I can review the change, apply it to production and see which version is running.

**Do you trust autogenerated migrations?**

> I use them as a draft. I check renames, defaults, indexes and data changes, because the tool only sees the difference between models and schema.

Приведи пример с переименованием: для инструмента это удаление и создание. Такой ответ показывает, что ты читал созданные файлы.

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

### Изменение без остановки

При обновлении сервера старая и новая версии кода какое-то время работают одновременно. Если миграция сразу удалит столбец, старый код начнёт падать. Поэтому несовместимое изменение разбивают на шаги. Подход называют expand and contract.

Например, поле `name` нужно заменить на `full_name`.

1. Добавить новый столбец, разрешив пустое значение.
2. Выпустить код, который пишет в оба столбца.
3. Заполнить старые строки частями.
4. Перевести чтение на новый столбец и сделать его обязательным.
5. В отдельном выпуске удалить старый.

Каждый шаг совместим с предыдущей версией кода, поэтому откат приложения не требует отката базы.

Большую таблицу обновляют порциями по несколько тысяч строк. Одна команда на миллионы строк долго держит блокировки и раздувает журнал. Создание индекса на работающей таблице PostgreSQL тоже блокирует запись, для этого есть `CREATE INDEX CONCURRENTLY`.

Откат миграции часто теряет данные: `downgrade` удалит столбец вместе с содержимым. В рабочей системе проблему обычно исправляют следующей миграцией, а не возвратом назад.

### На собеседовании: безопасные изменения

**How do you add a required column to a table that already has rows?**

> I add it with a server default, or in steps: add a nullable column, backfill the data, then set NOT NULL. For a large table I backfill in batches.

**How do you rename a column without downtime?**

> I do not rename it in one step. I add the new column, write to both, backfill, switch reads and drop the old one in a later release. This way old and new code can run together.

**What do you do if a migration fails in production?**

> First I check what was applied. PostgreSQL runs most schema changes in a transaction, so a failed migration usually leaves nothing behind. Then I fix it with a new migration and test it on a copy of the data.

SQLite в этом отличается: Alembic пишет `Will assume non-transactional DDL`, и часть шагов может остаться применённой. Поэтому миграции проверяют на той же базе, что и в рабочей среде.

**Should migrations run automatically when the app starts?**

> It is convenient for local development. With several instances they would compete, and a long migration would delay the start. In production I run them as a separate deployment step.

### Как рассказать о надёжности данных

> When a customer creates a ticket, my API stores the ticket and an audit event in one transaction, so there is never a ticket without history. A duplicate number violates the primary key, the transaction is rolled back and the client gets 409. The schema is managed by Alembic migrations that I review before applying. The remaining risk is a retried request, and I would solve it with an idempotency key.

В этом рассказе есть граница транзакции, обработка ошибки, история схемы и честно названный риск. К каждому пункту подготовь одно уточнение: где стоит `commit`, что увидит клиент, как откатить миграцию.

## Практика

За 10 минут подключи миграции к `support-assistant` и сохраняй обращение вместе с записью журнала.

1. За пять минут добавь модель `TicketEvent` с таблицей `ticket_events`: `id`, `ticket_id` с внешним ключом, `kind`. Удали `support.db`, подготовь Alembic и создай миграцию `0001` со всеми таблицами. В `env.py` перед `target_metadata` вызови `config.set_main_option("sqlalchemy.url", get_settings().database_url)`. Убери `create_all` из `init_db.py`, примени миграцию и добавь заказы.
2. За пять минут измени `add` в repository: обращение и событие `created` сохраняются одной транзакцией. При `IntegrityError` отмени её и вызови своё исключение `DuplicateTicket`.

Проверка `check_tx.py` дважды сохраняет обращение с одним номером.

```python
import asyncio

from sqlalchemy import func, select

from database import SessionLocal, engine
from models import Ticket, TicketEvent
from repository import DuplicateTicket, SupportRepository

async def main() -> None:
    for text in ["Нужен трек", "Повтор"]:
        async with SessionLocal() as session:
            ticket = Ticket(id="X1", order_id=43, text=text, queue="auto")
            try:
                await SupportRepository(session).add(ticket)
                print("saved")
            except DuplicateTicket:
                print("duplicate")
    async with SessionLocal() as session:
        print(await session.scalar(select(func.count(TicketEvent.id))))
    await engine.dispose()

asyncio.run(main())
```

```text
saved
duplicate
1
```

Событие одно: вторая попытка отменилась целиком. Объясни, что изменилось бы, если вызвать `commit` между обращением и событием.

## Что нужно уметь после занятия

- Объяснить ACID на одном примере.
- Выбрать границу транзакции для операции пользователя.
- Отменить транзакцию при ошибке и перевести её в понятную причину.
- Предотвратить потерянное обновление одной командой.
- Создать, прочитать, применить и откатить миграцию.
- Добавить обязательный столбец в таблицу, где уже есть строки.

## Контрольные вопросы

1. What is a database transaction?
2. What is a database migration?
3. What does each letter in ACID mean?
4. What happens to earlier changes when a transaction is rolled back?
5. What is a lost update and how do you prevent it?
6. How do you add a required column to a table that already has rows?
7. How do you rename a column without downtime?
