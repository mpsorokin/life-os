---
id: python-ai-10-testing-docker-intermediate
title: '10. Testing and Docker — Intermediate'
description: 'Как проверить правила и API через pytest, подменить внешние сервисы и запустить приложение с PostgreSQL и Redis одной командой.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - testing
  - docker
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

За прошлые занятия накопилось несколько файлов `check_*.py`. Их вывод приходится сравнивать глазами, часть требует пустой базы, а после входа по токену старый `check.py` пришлось править. Через месяц никто не вспомнит, какой результат был верным.

Новому разработчику тоже непросто. Ему нужны Python, PostgreSQL, Redis, правильные адреса и порядок команд. Один пропущенный шаг, и приложение не запускается.

Решим обе проблемы. Тесты сами сообщат, что сломалось, и не тронут рабочую базу. Docker Compose поднимет AI Customer Support Assistant v1 вместе с PostgreSQL и Redis одной командой. На этом backend-часть модуля готова, дальше к ней подключим языковую модель.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–13  | pytest и виды тестов     |
| 13–20  | Fixtures                 |
| 20–28  | Mocks                    |
| 28–37  | Dockerfile               |
| 37–45  | Docker Compose           |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Почему service из занятия 05 можно проверить без HTTP?
2. Чем `401` отличается от `403`?
3. Что произойдёт с отчётом, если не удалить ключ кеша?
4. Как приложение узнаёт адрес базы данных?

## pytest

Тест вызывает код с известными данными и сравнивает результат с ожидаемым. Unit test проверяет одну функцию или класс отдельно от базы и сети, поэтому работает быстро и точно указывает место ошибки. Integration test проверяет, как части работают вместе, например route, service и база. Он медленнее, зато находит ошибки на стыках. Нужны оба вида.

Установи pytest командой `uv add --dev pytest`. Флаг `--dev` отделяет инструменты разработки от зависимостей приложения. Сохрани правило доставки как `delivery.py`.

```python
def delivery_price(total: int, express: bool = False) -> int:
    if total < 0:
        raise ValueError("negative total")
    price = 0 if total >= 100 else 10
    return price + 5 if express else price
```

Рядом создай `test_delivery.py`. Имена файла и функций начинаются с `test_`, по ним pytest находит тесты.

```python
import pytest

from delivery import delivery_price

@pytest.mark.parametrize(
    ("total", "express", "expected"),
    [(99, False, 10), (100, False, 0), (100, True, 5)],
)
def test_price(total: int, express: bool, expected: int) -> None:
    assert delivery_price(total, express) == expected

def test_negative_total_is_rejected() -> None:
    with pytest.raises(ValueError, match="negative"):
        delivery_price(-1)
```

Запусти `uv run pytest -q test_delivery.py`. Время в последней строке у тебя будет другим.

```text
4 passed in 0.01s
```

Декоратор `parametrize` запустил один тест на трёх наборах данных. Значения 99 и 100 выбраны не случайно: ошибки чаще всего живут на границе условия. `pytest.raises` проверяет, что исключение действительно возникло.

В Jest ты пишешь `expect(x).toBe(y)`. Здесь достаточно обычного `assert`, а при неудаче pytest сам покажет обе стороны сравнения.

**Типичная ошибка.** Повторить в тесте формулу из кода. Если в формуле ошибка, тест ошибётся так же и пройдёт. Записывай ожидаемое число, посчитанное по правилу магазина.

### Что и на каком уровне проверять

Пирамида тестов подсказывает пропорцию. Внизу много быстрых unit tests на правила. Посередине меньше integration tests на работу с базой и API. Наверху несколько end-to-end tests, которые проходят главный сценарий через всю систему. Чем выше уровень, тем медленнее тест и труднее найти причину сбоя.

Хороший тест состоит из трёх шагов: arrange готовит данные, act выполняет одно действие, assert проверяет результат. Название сообщает правило: `test_cancelled_order_goes_to_manual_queue` полезнее, чем `test_create_2`. Когда такой тест упадёт, причина ясна из отчёта.

Проверяй поведение, а не устройство. Если тест ломается после переименования внутренней функции, хотя результат прежний, он мешает рефакторингу. В первую очередь тестируй правила с деньгами и доступом, границы условий и уже случавшиеся ошибки. Для исправленного бага сначала напиши тест, который его воспроизводит.

Coverage показывает, какие строки выполнялись во время тестов. Невыполненная строка точно не проверена. Обратное неверно: строка могла выполниться без единого `assert`. Поэтому 100 процентов не доказывают качество, а резкое падение показателя служит полезным сигналом.

Flaky test то проходит, то падает без изменений в коде. Частые причины: реальное время, случайные данные, порядок запуска, внешняя сеть. Такой тест быстро перестают замечать, поэтому его чинят или убирают, а не перезапускают до успеха.

### На собеседовании: виды тестов

**What is the difference between unit and integration testing?**

> A unit test checks one piece of logic in isolation. It is fast and shows exactly what is broken. An integration test checks that several parts work together, for example a repository with a real database. It is slower but catches wrong queries and configuration. I use many unit tests and fewer integration tests.

**What do you test first in a new service?**

> The rules where a mistake is expensive: money, permissions and limits. Then the main happy path through the API, and edge cases such as empty input and boundaries.

**Is 100 percent coverage a good goal?**

> Coverage finds untested code, but it does not prove that assertions are meaningful. I look at critical paths first and use coverage as a hint, not as a target.

**How do you test code that uses an LLM?**

> I separate deterministic code from the model. Parsing, validation and tool permissions get normal unit tests with a fake model. The quality of answers is measured by evaluation on a dataset, because exact text comparison would be unstable.

Для позиции AI Engineer последний вопрос почти обязателен. Главная мысль: обычные тесты и оценка качества ответов решают разные задачи.

### Тесты в CI

CI запускает проверки на отдельном сервере после каждого изменения. Обычный порядок: установить зависимости по lock-файлу, проверить стиль и типы, запустить unit tests, затем integration tests с базой в контейнере. Сначала идут быстрые проверки, чтобы автор узнал об ошибке за минуту. Ветку с упавшими тестами не объединяют с основной.

**What is test-driven development?**

> I write a failing test, make it pass with the simplest code, and then refactor. I find it most useful for clear rules and bug fixes. For exploratory work I may write tests after the design becomes stable.

**A test fails only sometimes. What do you do?**

> I treat it as a bug. I look for time, randomness, shared state, order or network, reproduce it by running the test many times, and make the input deterministic. Automatic retries only hide the problem.

Не говори, что строго следуешь TDD, если это не так. Интервьюер попросит пример, и честный ответ о смешанном подходе выглядит лучше.

## Fixtures

Многим тестам нужна одинаковая подготовка: клиент API, база, пользователь. Fixture готовит такой объект и передаёт его тесту по имени параметра. Это похоже на `Depends`: тест объявляет, что ему нужно, а pytest это создаёт.

```python
from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()
notes: list[str] = []

@app.post("/notes")
async def add_note(text: str) -> int:
    notes.append(text)
    return len(notes)

@pytest.fixture
def client() -> Iterator[TestClient]:
    notes.clear()
    with TestClient(app) as test_client:
        yield test_client

def test_first_note(client: TestClient) -> None:
    assert client.post("/notes", params={"text": "a"}).json() == 1

def test_starts_empty(client: TestClient) -> None:
    assert client.post("/notes", params={"text": "b"}).json() == 1
```

```text
2 passed in 0.20s
```

Код до `yield` выполняется перед тестом, код после него завершает работу. По умолчанию fixture создаётся заново для каждого теста. Поэтому второй тест начинает с пустого списка, хотя первый уже добавил запись.

Общие fixtures кладут в файл `conftest.py`. Импортировать их не нужно, pytest находит их сам.

**Типичная ошибка.** Рассчитывать на порядок тестов: первый создаёт запись, второй её читает. Запустишь второй отдельно, и он упадёт. Каждый тест готовит данные сам или получает их из fixture.

### Срок жизни fixture

Параметр `scope` определяет, как долго живёт объект. `function` действует по умолчанию и создаёт его для каждого теста. `module` и `session` используют один объект на файл или весь запуск. Широкий срок оправдан для дорогого ресурса, например контейнера с базой, но общий изменяемый объект связывает тесты между собой.

Обычная схема для базы: engine создаётся один раз, а каждый тест работает в своей транзакции, которая в конце отменяется. Так данные не остаются, и таблицы не создаются заново.

Fixture может зависеть от другой fixture, как зависимости в FastAPI. Встроенные тоже полезны: `tmp_path` даёт временную папку, `monkeypatch` меняет окружение и возвращает его после теста.

```python
import os

import pytest

def reply_limit() -> int:
    return int(os.environ.get("REPLY_LIMIT", "3"))

@pytest.fixture
def strict_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("REPLY_LIMIT", "1")

@pytest.mark.usefixtures("strict_limit")
def test_limit_from_environment() -> None:
    assert reply_limit() == 1

def test_default_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("REPLY_LIMIT", raising=False)
    assert reply_limit() == 3
```

```text
2 passed in 0.01s
```

Если менять `os.environ` вручную и забыть вернуть значение, следующий тест получит чужую настройку. `monkeypatch` отменяет изменение даже при падении теста.

### На собеседовании: fixtures

**What is a pytest fixture?**

> A fixture prepares something a test needs, such as a client or a database, and passes it by parameter name. With yield it can also clean up afterwards. Scope controls how often it is created. Shared fixtures live in conftest.py.

**How do you keep tests independent from each other?**

> Every test creates its own data and does not rely on order. For a database I roll back a transaction after each test or create a fresh schema. I avoid shared mutable state.

**How do you isolate database tests?** Перечисли варианты с ценой каждого: новая база в памяти проста, но SQLite отличается от PostgreSQL. Откат транзакции быстрый, но не подходит, если код сам делает `commit` без дополнительной настройки. Очистка таблиц универсальна и медленнее.

**What is the difference between a fixture and a helper function?**

> A helper is called explicitly and returns a value. A fixture is managed by pytest: it is injected by name, cached within its scope and can clean up. For simple object creation I prefer a plain function.

## Mocks

В unit test не отправляют настоящее письмо и не платят за вызов модели. Внешний сервис заменяют объектом, который возвращает заданный ответ и запоминает обращения. В стандартной библиотеке для этого есть `unittest.mock`, для async-методов подходит `AsyncMock`.

```python
import asyncio
from unittest.mock import AsyncMock

import pytest

class Mailer:
    async def send(self, email: str, text: str) -> bool:
        raise RuntimeError("real mail server")

class ReceiptService:
    def __init__(self, mailer: Mailer) -> None:
        self.mailer = mailer

    async def deliver(self, email: str) -> str:
        try:
            sent = await self.mailer.send(email, "Чек")
        except TimeoutError:
            return "retry later"
        return "sent" if sent else "rejected"

@pytest.mark.parametrize(
    ("answer", "expected"), [(True, "sent"), (False, "rejected")]
)
def test_deliver(answer: bool, expected: str) -> None:
    mailer = AsyncMock(spec=Mailer)
    mailer.send.return_value = answer
    result = asyncio.run(ReceiptService(mailer).deliver("anna@shop.test"))
    assert result == expected
    mailer.send.assert_awaited_once_with("anna@shop.test", "Чек")

def test_timeout() -> None:
    mailer = AsyncMock(spec=Mailer)
    mailer.send.side_effect = TimeoutError
    result = asyncio.run(ReceiptService(mailer).deliver("anna@shop.test"))
    assert result == "retry later"
```

```text
3 passed in 0.05s
```

Поле `return_value` задаёт ответ, `side_effect` вызывает ошибку. Так легко проверить сбой, который у настоящего сервера пришлось бы долго ждать. Сервис получает замену через конструктор, поэтому менять его код не понадобилось.

В FastAPI то же самое делает словарь `app.dependency_overrides`. Ключом служит исходная функция-зависимость, значением функция-замена. Ниже подставим через него модель, а в практике пользователя.

**Типичная ошибка.** Создать `AsyncMock()` без `spec`. Такой объект примет любой метод. Переименуешь `send`, и тест останется зелёным, хотя приложение сломано. С `spec=Mailer` обращение к несуществующему методу вызовет `AttributeError`.

Второй перекос: заменить всё подряд. Если подменить repository, SQL не проверится совсем. Для него нужен тест с настоящей базой.

### Чем заменяют зависимости

Словом mock часто называют любую замену, но разновидности стоит различать. Stub возвращает заранее заданный ответ. Mock дополнительно проверяет, как его вызвали. Fake работает по-настоящему, но упрощённо: `fakeredis` или база в памяти. Spy наблюдает за настоящим объектом.

Fake обычно удобнее, когда важен результат. Mock нужен, если важен сам факт вызова: письмо отправлено один раз, а при ошибке не отправлено вовсе. Много проверок вызовов делает тест копией реализации.

### Замена в FastAPI

Проверим адрес, который обращается к модели. Настоящий клиент в тесте не нужен.

```python
from collections.abc import Iterator
from typing import Annotated

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

class Model:
    def answer(self, question: str) -> str:
        raise RuntimeError("paid API call")

class FakeModel(Model):
    def answer(self, question: str) -> str:
        return f"answer to {question}"

app = FastAPI()

@app.get("/ask")
def ask(q: str, model: Annotated[Model, Depends(Model)]) -> dict[str, str]:
    return {"answer": model.answer(q)}

@pytest.fixture
def client() -> Iterator[TestClient]:
    app.dependency_overrides[Model] = FakeModel
    yield TestClient(app)
    app.dependency_overrides.clear()

def test_ask(client: TestClient) -> None:
    response = client.get("/ask", params={"q": "refund"})
    assert response.json() == {"answer": "answer to refund"}

def test_question_is_required(client: TestClient) -> None:
    assert client.get("/ask").status_code == 422
```

```text
2 passed in 0.20s
```

Проверка запроса, маршрут и формирование ответа настоящие, заменён только платный вызов. Очистка после `yield` обязательна: словарь принадлежит приложению и иначе повлияет на другие тесты.

Функция `patch` из `unittest.mock` заменяет имя в модуле на время теста. Заменять нужно там, где имя используют, а не там, где оно объявлено. Если `service.py` написал `from mail import send`, путь будет `service.send`. С передачей зависимостей через конструктор такая тонкость не возникает.

### На собеседовании: mocks

**When would you use a mock, and when a real database?**

> I mock external services that are slow, paid or unreliable, such as email or an LLM API. For repositories I prefer a real database, because a mock would not catch a wrong query or a missing constraint.

**What is the risk of too many mocks?**

> Tests pass while the real integration is broken. They also repeat the implementation, so refactoring becomes harder. I use specs, keep a few integration tests and mock only at the system boundary.

**What is the difference between a mock and a stub?**

> A stub returns prepared data. A mock also verifies how it was called.

**You use SQLite in tests and PostgreSQL in production. Is that fine?** Скажи о компромиссе: быстро, но отличаются типы, блокировки и часть SQL. Правила можно проверять на SQLite, а запросы и миграции стоит прогонять на PostgreSQL в контейнере.

**How would you test a timeout from an external API?**

> I make the fake raise a timeout error and check the behaviour: a retry, a fallback answer or a clear error. I do not wait for a real timeout, so the test stays fast.

Для вызова языковой модели этот сценарий обязателен: сбой провайдера случается регулярно, и приложение должно ответить понятным сообщением.

## Dockerfile

Docker image содержит приложение вместе с Python и библиотеками. Container это запущенный экземпляр image. На любом компьютере с Docker он ведёт себя одинаково, и фраза «у меня работает» теряет смысл.

Шаги сборки описывает `Dockerfile`.

```dockerfile
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.11 /uv /bin/uv
WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev

COPY . .
CMD ["uv", "run", "--no-dev", "uvicorn", "main:app", "--host", "0.0.0.0"]
```

Каждая инструкция создаёт слой, и Docker использует готовые слои повторно, пока их входные файлы не изменились. Поэтому сначала копируют только список зависимостей и устанавливают их, а код добавляют потом. После правки в `main.py` библиотеки не скачиваются заново. В Node.js так же копируют `package.json` раньше остального кода.

Флаг `--locked` требует, чтобы `uv.lock` соответствовал проекту, `--no-dev` пропускает pytest. Адрес `0.0.0.0` разрешает подключения снаружи контейнера. С обычным `127.0.0.1` сервер был бы виден только внутри него.

Чтобы в image не попало лишнее, создай `.dockerignore`.

```text
.venv
.git
.env
*.db
__pycache__
```

**Типичная ошибка.** Забыть `.env` в этом списке. Команда `COPY . .` положит ключи внутрь image, и их прочитает каждый, кто его получит. Секреты передают при запуске через переменные окружения.

### Image, container и виртуальная машина

Image это неизменяемый шаблон из слоёв. Container добавляет к нему тонкий слой для записи и запускает процесс. Из одного image можно запустить много контейнеров. Запись внутри контейнера исчезнет вместе с ним.

Виртуальная машина содержит собственную операционную систему с ядром. Контейнеры используют ядро хоста, поэтому запускаются за секунды и занимают меньше места. Изоляция у них слабее, чем у виртуальных машин.

### Инструкции, о которых спрашивают

`RUN` выполняется при сборке, `CMD` при запуске контейнера. `ENTRYPOINT` задаёт основную программу, а `CMD` в этом случае даёт ей аргументы по умолчанию. Запись списком `["uv", "run"]` запускает программу напрямую. Запись строкой оборачивает её в shell, и сигнал остановки может не дойти до приложения. Тогда Docker подождёт десять секунд и завершит процесс принудительно.

`EXPOSE` только документирует порт и ничего не открывает. Доступ снаружи даёт параметр `ports` или флаг `-p`.

Multi-stage build использует несколько `FROM` в одном файле. В первом этапе собирают зависимости, во второй копируют только готовый результат. Компиляторы и временные файлы не попадают в итоговый image, он меньше и содержит меньше уязвимостей.

По умолчанию процесс в контейнере работает от root. Если его взломают, прав у злоумышленника будет больше. В рабочем image создают обычного пользователя и переключаются на него через `USER`. Версию базового image фиксируют: тег `latest` завтра может указывать на другую сборку.

Секрет, переданный через `ARG` или скопированный и затем удалённый, остаётся в истории слоёв. Следующий слой скрывает файл, но не стирает его.

### На собеседовании: Docker

**What is the difference between an image and a container?**

> An image is a read-only template with the application and its dependencies. A container is a running instance of it with its own process and a writable layer. Data that must survive goes to a volume.

**How is a container different from a virtual machine?**

> A virtual machine has its own operating system kernel. Containers share the host kernel and isolate processes, so they are lighter and start faster, but the isolation is weaker.

**Why does a Dockerfile copy the dependency files before the source code?**

> Because of layer caching. Dependencies change rarely. If I copy them first, a code change does not reinstall everything.

**How would you make an image smaller and safer?**

> A slim base image, a multi-stage build, a .dockerignore file, a non-root user and pinned versions. Secrets are passed at runtime and never copied into the image.

Назови две меры и объясни каждую. Список без причин звучит заученно.

**What is the difference between CMD and ENTRYPOINT?**

> ENTRYPOINT defines the program that always runs. CMD gives the default command or default arguments, and it is easy to override at start. For an API I usually need only CMD.

**Where should a container write its logs?**

> To standard output. Docker and the platform collect them from there. A log file inside the container disappears with it.

## Docker Compose

Приложению нужны ещё PostgreSQL и Redis. Docker Compose описывает все сервисы, их настройки и связи в одном файле и запускает их вместе. Сохрани его как `compose.yaml`.

```yaml
services:
  app:
    build: .
    command: >
      sh -c "uv run --no-dev alembic upgrade head
      && uv run --no-dev python init_db.py
      && exec uv run --no-dev uvicorn main:app --host 0.0.0.0"
    ports:
      - '8000:8000'
    env_file: .env
    environment:
      SUPPORT_DATABASE_URL: postgresql+asyncpg://support:local-only@db:5432/support
      SUPPORT_REDIS_URL: redis://redis:6379/0
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy

  db:
    image: postgres:17
    environment:
      POSTGRES_USER: support
      POSTGRES_PASSWORD: local-only
      POSTGRES_DB: support
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U support']
      interval: 2s
      retries: 15

  redis:
    image: redis:8
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 2s
      retries: 15

volumes:
  db-data:
```

Имя сервиса работает как сетевой адрес: приложение подключается к `db` и `redis`. Код при этом не изменился, поменялись две переменные окружения из занятия 05. Запись `8000:8000` открывает порт контейнера на твоём компьютере. PostgreSQL и Redis наружу не открыты, их видит только приложение.

Проверка `healthcheck` нужна, потому что процесс базы запускается раньше, чем она готова принимать запросы. Условие `service_healthy` задерживает приложение до успешной проверки. Затем выполняются миграции и стартует сервер. Слово `exec` заменяет shell программой, чтобы сигнал остановки дошёл до неё.

Данные PostgreSQL лежат в volume `db-data`. Команда `docker compose down` удаляет контейнеры, а volume остаётся. С флагом `-v` удалятся и данные. Пароль `local-only` подходит лишь для запуска на своём компьютере.

**Типичная ошибка.** Указать в адресе базы `localhost`. Внутри контейнера это он сам, а PostgreSQL работает в соседнем. Используй имя сервиса.

### Сеть и данные

Compose создаёт общую сеть и встроенный DNS: имя сервиса превращается в адрес контейнера. Поэтому `db:5432` работает из `app`, но не с твоего компьютера. Чтобы подключиться к базе программой с хоста, нужно открыть порт через `ports`.

Volume управляется Docker и подходит для данных базы. Bind mount подключает конкретную папку компьютера и удобен при разработке: изменения кода сразу видны внутри контейнера. Данные базы в bind mount на Windows и macOS работают медленнее и иногда вызывают проблемы с правами.

`depends_on` без условия ждёт только запуска процесса. PostgreSQL в этот момент может ещё готовить данные. Условие `service_healthy` решает задачу при старте, но не позже: база может перезапуститься в любое время, поэтому приложение должно переживать обрыв подключения.

Миграции при старте удобны для одного экземпляра. Если их несколько, все попытаются изменить схему одновременно. Тогда миграцию запускают отдельным шагом перед обновлением приложения.

Compose рассчитан на один компьютер. Он не распределяет контейнеры между серверами и не заменяет упавший сервер. Для этого существуют оркестраторы, например Kubernetes, и управляемые платформы.

Полезные команды: `docker compose ps` показывает состояние, `logs -f app` выводит журнал, `exec app sh` открывает shell внутри контейнера, `up --build` пересобирает image после изменения кода.

### На собеседовании: Compose

**What is Docker Compose used for?**

> It describes a multi-container application in one YAML file and starts it with one command. For my project it runs the API, PostgreSQL and Redis with networks, volumes and health checks. I use it for local development and integration tests. For production across several servers I would use an orchestrator.

**Why does localhost not work for connecting to another container?**

> Inside a container localhost means the container itself. Services reach each other by service name through the Compose network.

**What happens to the database when you run docker compose down?**

> Containers and the network are removed, but named volumes stay, so the data is still there. With the -v flag the volumes are deleted too.

**The container starts and exits immediately. How do you debug it?**

> I check docker compose logs and the exit code first. Then I verify the command, environment variables and that dependencies are healthy. If needed, I run the image with a shell and start the command manually.

Последний вопрос проверяет опыт. Начинай с журнала, а не с перезапуска. Контейнер живёт, пока жив его главный процесс, поэтому немедленный выход почти всегда означает ошибку запуска или завершившуюся команду.

### Как рассказать о запуске проекта

> The project starts with one command. Compose runs the API, PostgreSQL and Redis, waits until they are healthy and applies migrations. Settings come from environment variables, so the same image can run in another environment. Business rules are covered by fast unit tests with a fake repository, and access rules are tested through the API. The next step is to run integration tests against PostgreSQL in CI.

На этом модуль Backend завершён. Проверь себя: сможешь ли ты за пять минут описать путь запроса от авторизации до базы, назвать место каждой проверки и объяснить, что случится при отказе Redis. Именно так обычно проходит обсуждение проекта на собеседовании.

## Практика

За 10 минут закрой правила `support-assistant` тестами и запусти проект в контейнерах.

Добавь в `pyproject.toml` настройку, чтобы тесты видели модули проекта.

```toml
[tool.pytest.ini_options]
pythonpath = ["."]
```

1. За четыре минуты напиши `tests/test_service.py`. Repository замени на `AsyncMock(spec=SupportRepository)`. Через `parametrize` проверь очередь для `paid`, `shipped` и `cancelled`. Отдельно проверь, что при исчерпанном лимите возникает твоё исключение, а `add` не вызывается.
2. За две минуты сохрани тест доступа из блока ниже как `tests/test_access.py` и допиши вторую проверку: без замены пользователя тот же адрес возвращает 401.
3. За четыре минуты установи драйвер командой `uv add asyncpg`, перенеси в проект `Dockerfile`, `.dockerignore` и `compose.yaml` из примеров и выполни `docker compose up --build -d`. Первая загрузка images может занять больше времени.

```python
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from auth import get_current_user
from main import app
from models import User

@pytest.fixture
def customer() -> Iterator[None]:
    user = User(id=1, email="test@shop.test", role="customer")
    app.dependency_overrides[get_current_user] = lambda: user
    yield
    app.dependency_overrides.clear()

@pytest.mark.usefixtures("customer")
def test_customer_cannot_open_report() -> None:
    assert TestClient(app).get("/report").status_code == 403
```

Итог команды `uv run pytest -q`.

```text
6 passed in 0.10s
```

Временно замени `>=` на `>` в проверке лимита: должен упасть ровно один тест. Затем открой `http://localhost:8000/docs`. Если страница не отвечает, причину покажет `docker compose logs app`.

## Что нужно уметь после занятия

- Выбрать уровень теста и объяснить выбор.
- Написать unit test для правила, включая границы и ошибки.
- Подготовить данные через fixture и не зависеть от порядка тестов.
- Заменить внешний сервис и назвать риск такой замены.
- Объяснить устройство image и порядок инструкций в Dockerfile.
- Запустить приложение, PostgreSQL и Redis одной командой.

## Контрольные вопросы

1. What is the difference between unit and integration testing?
2. What is Docker Compose used for?
3. What is a pytest fixture?
4. When would you use a mock, and when a real database?
5. What is the difference between an image and a container?
6. Why does a Dockerfile copy the dependency files before the source code?
7. How do you test code that uses an LLM?
