---
id: python-ai-05-architecture-intermediate
title: '05. Architecture — Intermediate'
description: 'Как разнести API обращений по слоям routes, services и repositories, собрать их через Depends и вынести настройки в окружение.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - fastapi
  - architecture
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Магазин меняет правило: по одному заказу теперь можно держать не больше трёх открытых обращений. Сейчас лимит записан прямо в обработчике `POST /tickets`. Через неделю те же обращения начнёт создавать AI-агент, минуя HTTP. Где он возьмёт лимит? Если скопировать проверку, при следующем изменении одну из копий забудут.

Разделим код AI Customer Support Assistant v1 на три части. Route принимает HTTP-запрос и отдаёт ответ. Service применяет правила магазина. Repository хранит данные. Соберём их вместе через `Depends`, а лимит вынесем в конфигурацию, чтобы менять его без правки кода. В конце модуля у ассистента будет REST API, в котором понятно, куда добавить базу данных из занятия 06 и вызов модели из модуля 3.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–12  | Services                 |
| 12–18  | Repositories             |
| 18–27  | Depends                  |
| 27–35  | Configuration            |
| 35–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Какой код ответа вернёт FastAPI, если тело запроса не прошло проверку Pydantic?
2. Чем `HTTPException` отличается от обычного `ValueError` для клиента API?
3. Зачем в занятии 02 правило маршрутизации вынесли в отдельный класс?
4. Почему пустой список нельзя ставить значением параметра по умолчанию?

## Services и правила магазина

Service отвечает на вопрос «что разрешает магазин». Он получает обычные значения Python и возвращает обычные объекты. О пути запроса, заголовках и кодах ответов он не знает. Поэтому один и тот же service вызывают route, фоновая задача и AI-агент.

Возьмём готовые ответы поддержки. Оператор выбирает шаблон по коду, а service подставляет имя клиента. Если шаблона нет, это нарушение правила, и о нём нужно сообщить. Код 404 здесь не подходит, потому что у фоновой задачи нет HTTP-ответа. Заведём собственный класс ошибки: достаточно унаследовать его от `Exception`.

```python
class TemplateNotFound(Exception):
    pass

class TemplateService:
    def __init__(self, templates: dict[str, str]) -> None:
        self.templates = templates

    def render(self, code: str, name: str) -> str:
        if code not in self.templates:
            raise TemplateNotFound(code)
        return self.templates[code].replace("{name}", name)

service = TemplateService({"receipt": "{name}, чек отправлен"})
print(service.render("receipt", "Анна"))
try:
    service.render("refund", "Анна")
except TemplateNotFound as error:
    print("not found:", error)
```

```text
Анна, чек отправлен
not found: refund
```

Запись `except TemplateNotFound as error` даёт имя пойманному исключению. При печати видно значение, которое передали при создании ошибки. Решение, что делать дальше, принимает вызывающий код: route превратит ошибку в 404, а фоновая задача запишет её в журнал.

В NestJS та же роль у класса с `@Injectable()`. Для service в Python специальный декоратор не нужен, это обычный класс с обычным конструктором.

**Типичная ошибка.** Вызвать `HTTPException` внутри service. Код заработает, но правило магазина окажется привязано к HTTP. Агент, который вызовет тот же метод, получит исключение веб-фреймворка и будет разбирать код 404 вместо понятной причины.

## Repositories и хранение данных

Repository отвечает на вопрос «где лежат данные и как их достать». У него простые операции: найти, сохранить, вернуть список. Правил магазина в нём нет. Service пользуется этими методами и не знает, что за ними стоит: словарь, PostgreSQL или чужой API.

```python
from dataclasses import dataclass

@dataclass
class Template:
    code: str
    text: str

class TemplateRepository:
    def __init__(self) -> None:
        self._items: dict[str, Template] = {}

    def get(self, code: str) -> Template | None:
        return self._items.get(code)

    def save(self, template: Template) -> None:
        self._items[template.code] = template

    def count(self) -> int:
        return len(self._items)

repo = TemplateRepository()
repo.save(Template("receipt", "Чек отправлен"))
repo.save(Template("receipt", "Чек уже в почте"))
print(repo.count(), repo.get("receipt"))
print(repo.get("refund"))
```

```text
1 Template(code='receipt', text='Чек уже в почте')
None
```

Подчёркивание в имени `_items` означает договорённость: это внутреннее поле, снаружи его не трогают. Python доступ не запрещает, в отличие от `#items` в JavaScript. Зато при переходе на базу данных поле исчезнет, а методы `get`, `save` и `count` останутся с теми же именами.

Обрати внимание на `None` для отсутствующего шаблона. Repository сообщает факт, а ошибкой его считает service. В одном сценарии отсутствие записи означает отказ, в другом это повод её создать.

**Типичная ошибка.** Перенести в repository проверку вроде «не больше трёх обращений на заказ». Когда лимит зависит от тарифа клиента, правило придётся искать среди запросов к данным. Repository может посчитать обращения, а сравнивает число с лимитом service.

## Depends и сборка слоёв

Route нужен service, service нужен repository. Создавать всю цепочку в каждом обработчике неудобно. В FastAPI это берёт на себя dependency injection: обработчик объявляет, что ему нужно, а фреймворк вызывает подходящую функцию и передаёт результат.

Запись `Annotated[TemplateService, Depends(get_service)]` состоит из двух частей. Первая говорит редактору, какой тип придёт в параметр. Вторая говорит FastAPI, какую функцию вызвать, чтобы его получить. Сами скобки `Depends(get_service)` функцию не запускают, они только запоминают её.

```python
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

class TemplateRepository:
    def __init__(self) -> None:
        self._items = {"receipt": "Чек отправлен"}

    def get(self, code: str) -> str | None:
        return self._items.get(code)

class TemplateService:
    def __init__(self, repo: TemplateRepository) -> None:
        self.repo = repo

    def preview(self, code: str) -> str | None:
        text = self.repo.get(code)
        return text.upper() if text else None

app = FastAPI()
repository = TemplateRepository()

def get_repository() -> TemplateRepository:
    return repository

def get_service(
    repo: Annotated[TemplateRepository, Depends(get_repository)],
) -> TemplateService:
    print("build service")
    return TemplateService(repo)

ServiceDep = Annotated[TemplateService, Depends(get_service)]

@app.get("/templates/{code}")
async def read_template(code: str, service: ServiceDep) -> dict[str, str]:
    text = service.preview(code)
    if text is None:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"code": code, "text": text}

client = TestClient(app)
print(client.get("/templates/receipt").json())
print(client.get("/templates/refund").status_code)
```

```text
build service
{'code': 'receipt', 'text': 'ЧЕК ОТПРАВЛЕН'}
build service
404
```

Проследи за первым запросом. FastAPI видит у `read_template` параметр `service` и находит `get_service`. У той есть своя зависимость, поэтому сначала вызывается `get_repository`. Затем готовый repository передаётся в `get_service`, а результат попадает в обработчик. Параметр `code` приходит из пути запроса, как в занятии 04.

Строка `build service` напечаталась дважды: зависимость выполняется заново для каждого запроса. Если внутри одного запроса она нужна нескольким получателям, FastAPI по умолчанию вызовет её один раз и передаст всем общий результат. Псевдоним `ServiceDep` избавляет от повторения длинной записи в каждом обработчике.

В NestJS контейнер подбирает зависимость по классу в конструкторе и обычно держит один экземпляр на всё приложение. В FastAPI ты сам пишешь функцию, которая возвращает нужный объект. Она решает, создать новый экземпляр или вернуть общий.

**Типичная ошибка.** Написать в `get_repository` строку `return TemplateRepository()`. Каждый запрос получит новое пустое хранилище. `POST` ответит 201, а следующий `GET` не найдёт созданную запись. Пока данные лежат в памяти, экземпляр должен быть один на процесс, поэтому в примере он создан на уровне модуля.

## Configuration и переменные окружения

Лимит обращений, адрес базы и ключ модели зависят от места запуска. На твоём компьютере они одни, на сервере другие. Код при этом одинаковый, поэтому такие значения приходят снаружи, обычно из переменных окружения.

Переменная окружения всегда строка. В Node.js после `process.env.LIMIT` её приходится преобразовывать и проверять самому. Библиотека `pydantic-settings` делает это по аннотациям полей. Установи её командой `uv add pydantic-settings`.

```python
import os

from pydantic import ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="SHOP_")

    reply_limit: int = 3
    signature: str = "Команда поддержки"

print(Settings().reply_limit)
os.environ["SHOP_REPLY_LIMIT"] = "5"
print(Settings().reply_limit + 1, Settings().signature)

os.environ["SHOP_REPLY_LIMIT"] = "many"
try:
    Settings()
except ValidationError as error:
    print(error.error_count(), error.errors()[0]["type"])
```

```text
3
6 Команда поддержки
1 int_parsing
```

Сначала переменной нет, и поле берёт значение по умолчанию. Затем строка `"5"` превращается в число, поэтому сложение работает. Имя переменной складывается из префикса и имени поля, регистр по умолчанию не важен. Строка `many` вызывает `ValidationError`. Если прочитать настройки при запуске, ошибка обнаружится сразу, а не на первом запросе клиента.

В примере переменные меняются прямо в коде, чтобы показать результат. В проекте их задаёт терминал, сервер или файл `.env`. Файл подключают параметром `env_file=".env"` в `SettingsConfigDict`. Если значение есть и в окружении, и в файле, побеждает окружение.

Настройки удобно получать через ту же систему зависимостей. Функцию `get_settings` помечают декоратором `@lru_cache` из модуля `functools`: он запоминает результат первого вызова, и настройки читаются один раз за время работы процесса.

**Типичная ошибка.** Записать ключ модели значением по умолчанию или отправить `.env` в git. Удалённый файл останется в истории, и ключ придётся отзывать. Добавь `.env` в `.gitignore`, а для секрета объяви поле без значения по умолчанию. Тогда приложение без ключа не запустится и назовёт пропущенное поле.

## Практика

За 20 минут раздели API обращений на слои, не меняя его поведения. Ниже отправная точка: сокращённая версия API, в которой всё лежит в одном файле. Прежние `main.py` и `api.py` в проекте `support-assistant` переименуй, например в `old_queue.py` и `old_api.py`: оттуда ещё понадобится `StorePolicy`. Затем сохрани этот код как новый `main.py` и установи зависимости командой `uv add "fastapi[standard]" pydantic-settings`.

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

MAX_TICKETS = 2
orders = {41: "paid", 42: "cancelled", 43: "shipped"}

class TicketCreate(BaseModel):
    order_id: int
    text: str = Field(min_length=1)

class TicketRead(BaseModel):
    id: str
    order_id: int
    text: str
    queue: str

app = FastAPI()
tickets: dict[str, TicketRead] = {}

@app.post("/tickets", status_code=201)
async def create_ticket(body: TicketCreate) -> TicketRead:
    if body.order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    same = [t for t in tickets.values() if t.order_id == body.order_id]
    if len(same) >= MAX_TICKETS:
        raise HTTPException(status_code=409, detail="Too many tickets")
    queue = "manual" if orders[body.order_id] == "cancelled" else "auto"
    number = len(tickets) + 1
    ticket = TicketRead(
        id=f"T{number}", order_id=body.order_id, text=body.text, queue=queue
    )
    tickets[ticket.id] = ticket
    return ticket

@app.get("/tickets/{ticket_id}")
async def read_ticket(ticket_id: str) -> TicketRead:
    if ticket_id not in tickets:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return tickets[ticket_id]
```

Запись `f"T{number}"` подставляет значение в строку, как шаблонная строка в TypeScript. Рядом создай `check.py`. Он проверяет API до и после твоих изменений.

```python
from fastapi.testclient import TestClient

from main import app

with TestClient(app) as client:
    for order_id in [41, 42, 99, 41, 41]:
        body = {"order_id": order_id, "text": "Где чек?"}
        response = client.post("/tickets", json=body)
        data = response.json()
        print(response.status_code, data.get("queue", data.get("detail")))
    print(client.get("/tickets/T2").json()["order_id"])
    print(client.get("/tickets/T9").status_code)
```

1. За две минуты запусти `uv run python check.py` на исходном коде и сохрани вывод.
2. За пять минут создай `repository.py`. Перенеси туда заказы и обращения. Нужны методы, которые находят заказ и обращение, считают обращения заказа, выдают следующий номер и добавляют запись.
3. За шесть минут создай `service.py`. Правила магазина переезжают сюда: существование заказа, лимит и выбор очереди. Для очереди используй `StorePolicy` из занятия 02. Для отказов заведи два своих исключения. Импортов из `fastapi` в файле быть не должно.
4. За четыре минуты создай `settings.py` с полем `max_tickets` и префиксом `SUPPORT_`. Собери repository, настройки и service через `Depends` в `main.py`. Обработчики вызывают service и переводят его исключения в 404 и 409.
5. За три минуты сравни вывод `check.py` с сохранённым.

Ожидаемый вывод до и после.

```text
201 auto
201 manual
404 Order not found
201 auto
409 Too many tickets
42
404
```

Затем запусти проверку с другим лимитом, не меняя код. В PowerShell задай `$env:SUPPORT_MAX_TICKETS = "1"`, в bash поставь `SUPPORT_MAX_TICKETS=1` перед командой. Четвёртая строка должна смениться на `409 Too many tickets`. Если в твоём API из занятия 04 есть изменение и удаление обращений, перенеси их тем же способом. После удаления номер по количеству записей может повториться, тогда верни отдельный счётчик из занятия 04.

## Что нужно уметь после занятия

- Объяснить, за что отвечают route, service и repository.
- Написать service, который работает без HTTP.
- Перевести ошибку правила в код ответа на уровне route.
- Собрать цепочку зависимостей через `Annotated` и `Depends`.
- Объяснить, когда выполняется функция-зависимость.
- Прочитать настройки из окружения с проверкой типов.

## Контрольные вопросы

1. How does dependency injection work in FastAPI?
2. What is the responsibility of a service layer?
3. Why should a repository not contain business rules?
4. Why is raising HTTPException inside a service a problem?
5. How often does FastAPI call a dependency function?
6. What happens if an in-memory repository is created for every request?
7. How does pydantic-settings convert environment variables?
