---
id: python-ai-04-fastapi-intermediate
title: '04. FastAPI — Intermediate'
description: 'Как принять обращение через REST API, проверить тело запроса в Pydantic v2 и пройти весь цикл от создания до удаления в Swagger UI.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - fastapi
  - pydantic
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

В первой партии обращений T3 содержало одни пробелы, а T4 ссылалось на заказ 99. В отчёте оба идентификатора оказались в списке `invalid`. Теперь оператор вводит обращения по одному через интерфейс. Для T3 ему нужно подсветить поле сообщения. Для T4 стоит предложить проверить номер заказа. Как клиентское приложение поймёт, что именно нужно исправить?

Добавим в AI Customer Support Assistant v1 HTTP-интерфейс к очереди. FastAPI свяжет метод и путь с функцией Python. Pydantic проверит входные данные. Знакомые по занятию 02 объекты `Order` и `Ticket` останутся внутри приложения. Проверим поведение через локальный клиент и повторим действия оператора в Swagger UI. На следующем занятии свяжем обработчики с асинхронным сбором данных из занятия 03.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–12  | Routing и TestClient     |
| 12–20  | Pydantic v2 и dataclass  |
| 20–26  | Validation и 422         |
| 26–34  | CRUD и коды успеха       |
| 34–40  | HTTPException и 404      |
| 40–45  | OpenAPI и Swagger UI     |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Почему нельзя хранить обращения T1 и T6 под одним ключом 41?
2. Что произойдёт, если передать строку в поле `int` обычного dataclass?
3. Когда декоратор получает функцию, которую он оформляет?
4. Как вызвать асинхронную функцию, если внутри обработчика уже работает event loop?

## Routing и TestClient

В корне `support-assistant` установи зависимости командой `uv add "fastapi[standard]" "pydantic>=2,<3" httpx`. В набор standard входят инструменты для запуска сервера. Каждый пример запускай отдельно через `uv run python demo.py`. Клиент `TestClient` вызывает приложение внутри того же процесса. Открывать порт и обращаться к внешним серверам для этих проверок не требуется.

Маршрут определяют метод HTTP и шаблон пути. Когда Python выполняет определение функции, декоратор `@app.get` регистрирует её для запросов GET. При совпадении маршрута FastAPI извлекает значения из запроса и передаёт их функции. В NestJS ты мог явно указать `@Param` и `@Query`. Здесь обрати внимание на имена аргументов и их аннотации.

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/queues/{queue_id}")
async def queue(queue_id: int, limit: int = 5) -> dict[str, int]:
    return {"id": queue_id, "limit": limit}

client = TestClient(app)
print(client.get("/queues/7").json())
print(client.get("/queues/7?limit=2").json())
print(client.get("/queues/chat").status_code)
```

```text
{'id': 7, 'limit': 5}
{'id': 7, 'limit': 2}
422
```

Имя `queue_id` есть в фигурных скобках, поэтому значение приходит из пути. Простой параметр `limit` отсутствует в шаблоне и берётся из строки запроса. При первом вызове срабатывает значение по умолчанию. При втором FastAPI преобразует текст `2` из URL в целое число. При третьем путь подходит по форме, но значение `chat` невозможно разобрать как `int`.

Хотя обработчик объявлен через `async def`, методы `TestClient` вызываются синхронно. Внутри обработчика можно использовать `await` для асинхронного запроса из занятия 03. В тесте результат `client.get` уже готов к чтению.

**Типичная ошибка.** Записать в пути `{queue_id}`, а аргумент назвать `id`. FastAPI начнёт искать обязательный параметр `id` в строке запроса. При неожиданном 422 посмотри, откуда приложение пыталось взять значение.

### Порядок маршрутов

FastAPI проверяет маршруты в порядке объявления и берёт первый подходящий. Поэтому конкретный путь ставят раньше шаблона.

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/orders/latest")
async def latest() -> dict[str, str]:
    return {"order": "latest"}

@app.get("/orders/{order_id}")
async def by_id(order_id: int) -> dict[str, int]:
    return {"order": order_id}

client = TestClient(app)
print(client.get("/orders/latest").json())
print(client.get("/orders/41").json())
```

```text
{'order': 'latest'}
{'order': 41}
```

Если поменять функции местами, запрос `/orders/latest` попадёт в шаблон и вернёт 422: слово `latest` не превращается в число.

### `async def` или `def`

FastAPI принимает оба варианта. Обработчик `async def` выполняется прямо в event loop, поэтому внутри нужны async-клиенты. Обычный `def` FastAPI запускает в отдельном потоке, и блокирующий вызов там не остановит остальных. Худшее сочетание: `async def` с синхронным запросом к базе внутри.

FastAPI построен на Starlette и работает по протоколу ASGI, стандарту для асинхронных Python-серверов. Сервер Uvicorn принимает соединения и передаёт запросы приложению. Когда нужно занять несколько ядер, запускают несколько процессов.

### На собеседовании: FastAPI

**How does FastAPI distinguish path parameters, query parameters and request bodies?**

> Names that appear in the path template are path parameters. Simple types that are not in the path are query parameters. Pydantic models are read from the JSON body. I can override this with Path, Query and Body.

**Why did you choose FastAPI?**

> It uses type hints for validation and documentation, supports async I/O and has a simple dependency system. That fits an AI service, which spends most of its time waiting for a model or a database. Django would be a better fit if I needed an admin panel and a full web framework out of the box.

Называй условия, при которых выбрал бы другое. Ответ «FastAPI быстрее» легко разобьют вопросом «быстрее чего и на какой нагрузке».

**When do you use async def and when def for an endpoint?**

> async def when the libraries inside are asynchronous. def when I call blocking code, because FastAPI runs it in a thread pool. Blocking code inside async def would freeze the event loop.

**What is ASGI?** Это договор между сервером и приложением для асинхронной работы, преемник синхронного WSGI. Он поддерживает долгие соединения, например WebSocket и потоковую передачу ответа модели.

**How does a request travel through a FastAPI application?**

> The server accepts the connection and passes the request to the app. Middleware runs first, then the router finds an endpoint. FastAPI resolves dependencies and validates input, calls my function, validates and serializes the result, and the response goes back through the middleware.

Middleware это код вокруг каждого запроса: журнал, измерение времени, CORS. Правила магазина в нём не размещают, потому что он не знает о смысле данных.

## Pydantic v2 и dataclass

Аннотация TypeScript помогает при компиляции, но не проверяет JSON, пришедший по сети. Обычный Python dataclass тоже доверяет аргументам конструктора. Он удобен, когда приложение уже проверило вход. На границе API нужна операция, которая принимает неизвестные данные и либо создаёт объект заданной формы, либо объясняет, какие поля не прошли проверку.

Модель Pydantic наследует `BaseModel`. Метод `model_validate` принимает входные данные и применяет правила полей во время выполнения. Метод `model_dump` превращает экземпляр в словарь. Для FastAPI одна модель может служить и описанием ожидаемого JSON в документации. Сравним две версии записи о числе попыток отправки ответа.

```python
from dataclasses import dataclass
from pydantic import BaseModel, Field

@dataclass
class Retry:
    attempts: int

class RetryInput(BaseModel):
    attempts: int = Field(ge=0)

raw = {"attempts": "2"}
internal = Retry(raw["attempts"])
checked = RetryInput.model_validate(raw)
print(repr(internal.attempts))
print(checked.model_dump())
print(raw)
```

```text
'2'
{'attempts': 2}
{'attempts': '2'}
```

Кавычки в первой строке показывают, что внутри dataclass сохранилась строка. Pydantic в обычном режиме допускает некоторые преобразования. Вторая строка содержит целое число, а исходный словарь остался прежним. Ограничение `ge=0` означает «больше или равно нулю». Для строго положительного значения подойдёт `gt=0`. Если поле должно принимать только целое число без преобразования из строки, задай `Field(strict=True, gt=0)`.

**Типичная ошибка.** Считать, что успешная проверка положительного номера гарантирует наличие заказа. Модель способна проверить форму номера 99. Для проверки существования придётся отдельно посмотреть на данные магазина.

### Правило для нескольких полей

`Field` проверяет одно поле. Если правило связывает два, используют `model_validator`. Режим `after` означает, что типы уже проверены.

```python
from pydantic import BaseModel, ValidationError, model_validator

class Period(BaseModel):
    start: int
    end: int

    @model_validator(mode="after")
    def check_order(self) -> "Period":
        if self.end < self.start:
            raise ValueError("end before start")
        return self

print(Period(start=1, end="3"))
try:
    Period(start=5, end=2)
except ValidationError as error:
    print(error.error_count(), error.errors()[0]["msg"])
```

```text
start=1 end=3
1 Value error, end before start
```

Обычный `ValueError` внутри проверки Pydantic превращает в `ValidationError` с перечнем проблем. В валидаторе оставляют правила о самих данных. Запрос к базе там прятать не стоит: проверка существования заказа относится к логике приложения.

Те же модели пригодятся при работе с LLM. Ответ модели в формате JSON тоже приходит извне, и его точно так же нужно проверить до использования.

### На собеседовании: Pydantic

**What is Pydantic used for?**

> Parsing and validating data at runtime based on type hints. It converts compatible values, reports clear errors and serializes models back to JSON. FastAPI uses it for requests, responses and the OpenAPI schema. I also use it for settings and for structured output from an LLM.

**How does a standard dataclass differ from a Pydantic model at runtime?**

> A dataclass stores whatever I pass. A Pydantic model validates and may convert the input, and raises an error if it does not fit. Validation costs time, so I use Pydantic at the boundary and simpler objects inside.

**What is the difference between parsing and validation?** Pydantic не просто отвечает «верно» или «неверно», он возвращает значение нужного типа: из `"3"` получилось число. Если преобразование нежелательно, включают строгий режим.

## Validation и ответ 422

Когда параметр обработчика имеет тип модели Pydantic, FastAPI по умолчанию читает такую модель из тела запроса. У POST может быть одновременно параметр пути и тело. Клиент посылает JSON через аргумент `json=`. При одном параметре модели поля обычно лежат прямо в корне объекта, без дополнительного ключа с именем аргумента.

Для короткого заголовка ответа оператору нужны два правила. Пробелы по краям надо убрать, а после очистки должен остаться хотя бы один символ. Настройка `str_strip_whitespace` действует на строковые поля модели. Параметр `min_length` задаёт нижнюю границу длины конкретного поля.

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI()

class Subject(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=80)

@app.post("/preview")
async def preview(body: Subject) -> Subject:
    return body

client = TestClient(app)
print(client.post("/preview", json={"title": "  Refund  "}).json())
bad = client.post("/preview", json={"title": "   "})
print(bad.status_code, bad.json()["detail"][0]["loc"])
```

```text
{'title': 'Refund'}
422 ['body', 'title']
```

Если входные данные нарушают схему, FastAPI по умолчанию вернёт 422 до вызова обработчика. В `detail` лежит список ошибок. Поле `loc` первой ошибки указывает на источник данных и имя поля. Для примера с `/queues/chat` там были бы `path` и `queue_id`. Интерфейс может использовать эту информацию для выбора поля ввода.

Настройка `extra="forbid"` отклоняет незнакомые ключи. Она полезна, если клиент при изменении сообщения случайно присылает ещё и номер заказа. В ответ он сразу увидит, что приложение не поддерживает такое изменение.

**Типичная ошибка.** Ограничиться `min_length=1`. Без удаления пробелов строка из трёх пробелов имеет длину три. Проверь именно тот ввод, на котором потерялось обращение T3.

### Проверка ответа

Входом проверка не ограничивается. Модель ответа отсекает поля, которые клиент видеть не должен.

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

app = FastAPI()

class UserOut(BaseModel):
    name: str

@app.get("/me", response_model=UserOut)
async def me() -> dict[str, str]:
    return {"name": "Anna", "password_hash": "secret"}

print(TestClient(app).get("/me").json())
```

```text
{'name': 'Anna'}
```

Обработчик вернул лишнее поле, но в ответ оно не попало. Поэтому для входа, ответа и таблицы обычно заводят разные модели, даже если поля похожи. Одна общая модель однажды опубликует внутреннее поле или позволит клиенту самому назначить себе роль. Вторая ошибка называется mass assignment.

### На собеседовании: проверка

**What happens when a request body is invalid in FastAPI?**

> FastAPI returns 422 before calling my function. The response contains a list of errors with the location, message and type, so the client can highlight the right field.

**Why do you separate request, response and database models?**

> They change for different reasons. The request model contains only what a client may set. The response model hides internal fields. The database model follows storage. A single model risks leaking data or accepting fields such as role.

**Is frontend validation enough?**

> No. It improves the user experience, but anyone can call the API directly. The server must validate every request.

## CRUD и коды успешных ответов

CRUD объединяет создание, чтение, изменение и удаление ресурса. У коллекции и отдельного элемента разные адреса. Для чтения обоих подходит GET. Пустая коллекция существует, поэтому при отсутствии записей клиент получает 200 и пустой список. У запроса одного элемента результат зависит от наличия конкретного ключа.

| Действие             | Запрос                | Успех                    |
| -------------------- | --------------------- | ------------------------ |
| Создать              | `POST /notes`         | 201 и созданная запись   |
| Прочитать список     | `GET /notes`          | 200 и массив             |
| Прочитать одну       | `GET /notes/{key}`    | 200 и объект             |
| Изменить часть полей | `PATCH /notes/{key}`  | 200 и обновлённый объект |
| Удалить              | `DELETE /notes/{key}` | 204 без тела             |

Сравни две операции с временной меткой оператора. POST создаёт метку и возвращает её представление. DELETE удаляет метку, а клиенту достаточно подтверждения успеха. Для краткости в этом примере есть только одна позиция и заранее известная последовательность вызовов.

```python
from fastapi import FastAPI, Response
from fastapi.testclient import TestClient

app = FastAPI()
flags: list[str] = []

@app.post("/flags", status_code=201)
async def mark() -> dict[str, str]:
    flags.append("review")
    return {"flag": flags[0]}

@app.delete("/flags", status_code=204)
async def clear() -> Response:
    flags.clear()
    return Response(status_code=204)

client = TestClient(app)
created = client.post("/flags")
print(created.status_code, created.json())
deleted = client.delete("/flags")
print(deleted.status_code, deleted.content)
```

```text
201 {'flag': 'review'}
204 b''
```

Аргумент `status_code` в декораторе задаёт обычный код ответа и отражается в документации. Если возвращаешь готовый `Response`, он сам несёт статус. Запись `b''` обозначает пустую последовательность байтов. Вызов `deleted.json()` завершится ошибкой, потому что разбирать нечего.

Для нескольких записей заведи словарь с идентификатором в качестве ключа. Метод `values()` даёт значения, а `list` собирает их в список в порядке вставки. При PATCH найди текущий объект и присвой новое значение только изменяемому атрибуту. Для удаления известного ключа используй `del records[key]`. Словарь живёт в памяти процесса. После перезапуска созданные записи пропадут.

**Типичная ошибка.** Вычислять новый номер как длину словаря плюс один. После удаления первой из двух записей такой расчёт снова даст два. Для практики подойдёт отдельный счётчик. Его можно хранить в словаре `counter = {"next": 1}`, увеличивать после успешного создания и получать строковый идентификатор через `"T" + str(number)`.

### Безопасные и идемпотентные методы

Безопасный метод не меняет данные. Идемпотентный можно повторить, и состояние сервера останется таким же, как после одного вызова.

| Метод  | Безопасный | Идемпотентный       |
| ------ | ---------- | ------------------- |
| GET    | да         | да                  |
| PUT    | нет        | да                  |
| DELETE | нет        | да                  |
| PATCH  | нет        | зависит от операции |
| POST   | нет        | нет                 |

Второй DELETE может вернуть 404, но записи всё равно нет, поэтому метод идемпотентен. Повторный POST создаст вторую запись. Это важно, когда клиент не дождался ответа и повторяет запрос.

PUT заменяет ресурс целиком, PATCH меняет часть. При PATCH нужно отличить «поле не прислали» от «прислали null».

```python
from pydantic import BaseModel

class NotePatch(BaseModel):
    title: str | None = None
    comment: str | None = None

note = {"title": "Refund", "comment": "call back"}
change = NotePatch.model_validate({"comment": None})
print(change.model_dump())
print(change.model_dump(exclude_unset=True))
note.update(change.model_dump(exclude_unset=True))
print(note)
```

```text
{'title': None, 'comment': None}
{'comment': None}
{'title': 'Refund', 'comment': None}
```

Без `exclude_unset=True` запрос стёр бы заголовок, о котором клиент ничего не говорил.

### Адреса и списки

Путь называет ресурс существительным во множественном числе, действие выражает метод: `POST /tickets`, а не `/createTicket`. Большие списки отдают частями через `limit` и `offset`. Верхнюю границу задаёт сервер, иначе один клиент запросит миллион строк.

### На собеседовании: REST

**What is the difference between PUT and PATCH?**

> PUT replaces the whole resource and is idempotent. PATCH changes only the fields that were sent. With Pydantic I use exclude_unset to tell a missing field from an explicit null.

**What does idempotent mean, and which methods are idempotent?**

> Repeating the request leaves the server in the same state as sending it once. GET, PUT and DELETE are idempotent, POST is not. For a POST that must be safe to retry I use an idempotency key.

**What does a 201 response tell the client?** Ресурс создан. Вместе с кодом возвращают созданную запись с её `id`, часто ещё и заголовок `Location` с адресом. Код 202 означает другое: запрос принят, а работа закончится позже.

**Why should a client avoid calling json() on a 204 response?** Тела у ответа нет, поэтому разбор завершится ошибкой.

**How would you return a large list from an API?**

> With pagination: a default and a maximum limit, a stable order, and filters on the server. I return the items and what is needed to load the next page. I never return the whole table.

Продолжение обычно касается вставки новых записей между страницами. При `offset` элемент может повториться или потеряться, поэтому для ленты удобнее передавать `id` последней полученной записи.

## HTTPException и ответ 404

Пусть оператор открывает сохранённый шаблон. Ключ передан корректно, но шаблон могли удалить. Чтобы прервать обработку с известным HTTP-статусом, подними `HTTPException`. FastAPI сформирует ответ и поместит переданное описание в поле `detail`.

```python
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()
templates = {"receipt": "Send a copy"}

@app.get("/templates/{key}")
async def lookup(key: str) -> dict[str, str]:
    if key not in templates:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"title": templates[key]}

client = TestClient(app)
print(client.get("/templates/receipt").json())
missing = client.get("/templates/refund")
print(missing.status_code, missing.json())
```

```text
{'title': 'Send a copy'}
404 {'detail': 'Template not found'}
```

То же правило действует, если отсутствует связанный объект. Допустим, запрос на создание записи ссылается на неизвестный заказ. Сначала FastAPI проверяет тело, затем обработчик ищет заказ. Только после успешного поиска можно выделять идентификатор и менять словарь. При ошибке в теле и неизвестном заказе одновременно первым сработает 422.

**Типичная ошибка.** Написать `return HTTPException(...)`. Возврат объекта идёт по обычному пути обработки результата. Для прекращения работы с кодом 404 используй `raise`. Проверь статус отдельно от текста ошибки.

### Какой код выбрать

| Код | Когда                                  |
| --- | -------------------------------------- |
| 400 | запрос некорректен в целом             |
| 401 | пользователь не вошёл                  |
| 403 | вошёл, но прав нет                     |
| 404 | ресурс не найден                       |
| 409 | запрос противоречит текущему состоянию |
| 422 | тело или параметры не прошли проверку  |
| 500 | ошибка сервера                         |
| 503 | сервис временно недоступен             |

Коды 4xx говорят клиенту: исправь запрос. Коды 5xx говорят: проблема у нас, можно повторить позже. Поэтому неизвестный заказ нельзя возвращать как 500, а сбой базы как 400. Ответ 200 с полем `error` внутри тоже плох: мониторинг и клиентские библиотеки сочтут запрос успешным.

Необработанное исключение FastAPI превращает в 500 без подробностей. Это правильно: текст ошибки и stack trace раскрывают устройство системы. Подробности записывают в журнал, а клиенту отдают номер запроса, по которому поддержка найдёт запись.

### На собеседовании: ошибки

**When would you return 404 instead of 422?**

> 422 means the input itself is invalid, for example text instead of a number. 404 means the input is well formed but the resource does not exist.

**When do you use 409?**

> When the request is valid but conflicts with the current state: the email is already taken, or the ticket limit is reached.

**How do you design error responses for an API?**

> I use correct status codes and one consistent JSON format with a stable code and a readable message. The client logic depends on the code, not on the text. Internal details stay in the logs.

## OpenAPI и Swagger UI

FastAPI собирает из зарегистрированных маршрутов описание OpenAPI. В нём клиент может найти пути, методы, параметры и схемы ответов. Swagger UI читает это описание и строит интерактивную страницу. Проверим наличие операции в самой схеме, чтобы отличить ошибку регистрации от проблемы с отображением страницы.

Стандартная страница FastAPI загружает файлы Swagger UI с CDN. Для работы без внешних серверов установи пакет командой `uv add fastapi-offline`. Функция `FastAPIOffline()` создаёт приложение FastAPI и подключает локальные копии скрипта и стилей. Используй её и в практике.

```python
from fastapi_offline import FastAPIOffline
from fastapi.testclient import TestClient

app = FastAPIOffline()

@app.get("/health")
async def health() -> dict[str, bool]:
    return {"ready": True}

client = TestClient(app)
schema = client.get("/openapi.json").json()
print("get" in schema["paths"]["/health"])
print(client.get("/docs").status_code)
```

```text
True
200
```

Сохрани этот пример в `api.py`, оставив импорт FastAPIOffline, создание приложения и функцию с декоратором. Запусти сервер из каталога проекта.

```bash
uv run uvicorn api:app
```

Здесь `api` обозначает модуль из файла `api.py`, а `app` — объект внутри него. Открой `http://127.0.0.1:8000/docs`, раскрой `GET /health`, нажми **Try it out**, затем **Execute**. В разделе **Server response** проверь код 200 и поле `ready` со значением `true`. Останови сервер через Ctrl+C перед запуском практики.

**Типичная ошибка.** Создать запись через `TestClient` в отдельном скрипте и искать её в Swagger UI запущенного сервера. Это два процесса с разной памятью. Всю последовательность ручных проверок пройди на одном экземпляре приложения.

### Польза схемы

OpenAPI описывает договор между backend и клиентом. По нему создают клиент для TypeScript, и ошибка в имени поля обнаружится при сборке frontend, а не у пользователя. В FastAPI схема строится из кода, поэтому не расходится с ним.

Изменение API бывает совместимым и ломающим. Новое необязательное поле в запросе клиентов не сломает. Переименование поля или новое обязательное сломает. Для ломающих изменений вводят версию, например `/v2/tickets`, и какое-то время поддерживают обе.

### На собеседовании: документация

**How does Swagger UI discover the available endpoints?**

> FastAPI generates an OpenAPI schema from routes, type hints and Pydantic models. Swagger UI loads it from /openapi.json and renders an interactive page.

**How do you change an API without breaking clients?**

> I add optional fields and keep the old ones. For a breaking change I publish a new version, announce the deadline and watch usage of the old one before removing it.

### Как рассказать об API

> I built a REST API for support tickets with FastAPI. Pydantic models validate the input, so blank text is rejected with 422 and points to the field. An unknown order returns 404, because the request is well formed but the resource is missing. The schema is generated from the code, and I checked the main scenario with TestClient and Swagger UI. Tickets are stored in memory for now, and the next step is a database.

Такой рассказ объясняет выбор двух кодов ошибки, а не перечисляет адреса. Следующий вопрос предсказуем: что будет с данными после перезапуска или при двух процессах. Ответ: память у каждого своя, поэтому нужна общая база.

## Практика

За 10 минут создай в `support-assistant/api.py` API обращений. Возьми `Order` и `Ticket` из занятия 02, заказы 41 `paid`, 42 `cancelled` и 43 `shipped`, обращения храни в словаре.

1. За три минуты опиши модель входа: целое `order_id` больше нуля без преобразования из строки и `text`, непустой после очистки. Лишние ключи запрети.
2. За семь минут добавь `POST /tickets`, `GET /tickets` и `GET /tickets/{ticket_id}`. Номера T1, T2 и далее выдаёт счётчик. Неизвестный заказ и отсутствующее обращение дают 404. Возвращать можно сами объекты `Ticket`.

Сохрани проверку как `check_api.py`.

```python
from fastapi.testclient import TestClient

from api import app

client = TestClient(app)
for order_id, text in [(41, "  Где чек? "), (41, "   "), (99, "Где заказ?")]:
    body = {"order_id": order_id, "text": text}
    print(client.post("/tickets", json=body).status_code)
print(client.get("/tickets").json())
for ticket_id in ["T1", "T9"]:
    print(ticket_id, client.get(f"/tickets/{ticket_id}").status_code)
```

```text
201
422
404
[{'id': 'T1', 'order_id': 41, 'text': 'Где чек?'}]
T1 200
T9 404
```

Затем запусти сервер и повтори создание через Swagger UI. Изменение и удаление добавь самостоятельно после занятия по таблице CRUD.

## Что нужно уметь после занятия

- Связать HTTP-метод и путь с типизированным обработчиком.
- Различить параметры пути, строки запроса и тела.
- Объяснить роль Pydantic при проверке данных во время выполнения.
- Реализовать CRUD и выбрать код успешного ответа.
- Различить отсутствие ресурса и ошибку проверки входа.
- Проверить сценарий через TestClient и Swagger UI.

## Контрольные вопросы

1. How does FastAPI distinguish path parameters, query parameters and request bodies?
2. What is Pydantic used for?
3. How does a standard dataclass differ from a Pydantic model at runtime?
4. When would you return 404 instead of 422?
5. What is the difference between PUT and PATCH?
6. When do you use async def and when def for an endpoint?
7. How does Swagger UI discover the available endpoints?
