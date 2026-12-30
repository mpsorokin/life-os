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
| 05–12  | Слои приложения          |
| 12–19  | Services                 |
| 19–26  | Repositories             |
| 26–36  | Depends                  |
| 36–42  | Configuration            |
| 42–45  | Рассказ об архитектуре   |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Какой код ответа вернёт FastAPI, если тело запроса не прошло проверку Pydantic?
2. Чем `HTTPException` отличается от обычного `ValueError` для клиента API?
3. Зачем в занятии 02 правило маршрутизации вынесли в отдельный класс?
4. Почему пустой список нельзя ставить значением параметра по умолчанию?

## Слои приложения

Архитектура отвечает на практический вопрос: сколько файлов придётся открыть, чтобы изменить одно правило. Если проверка лимита, SQL и коды ответов лежат в одной функции, любое изменение затрагивает всё сразу. Разделение на слои отводит каждой причине изменений своё место.

| Слой       | Знает                            | Не знает               |
| ---------- | -------------------------------- | ---------------------- |
| Route      | путь, тело запроса, коды ответов | правила магазина, SQL  |
| Service    | правила и порядок действий       | HTTP, способ хранения  |
| Repository | запросы и структуру хранения     | HTTP, правила магазина |

Вызовы идут в одну сторону: route обращается к service, service к repository. Обратных импортов нет. Это легко проверить: в файле с правилами не должно быть слова `fastapi`, а в файле с запросами не должно быть слова «лимит».

Два термина помогают объяснить пользу. Cohesion показывает, насколько код внутри модуля связан общей задачей, и должна быть высокой. Coupling показывает, насколько модули зависят от подробностей друг друга, и должен быть низким. Service с правилами обращений имеет высокую cohesion. Route, который сам пишет SQL, создаёт сильный coupling между HTTP и структурой таблиц.

У слоёв есть цена: больше файлов и вызовов. Для скрипта на сто строк или API с тремя простыми адресами хватит функций в одном модуле. Делить стоит, когда правило нужно в двух местах, тесты требуют поднимать базу ради одного условия или обработчик перестал помещаться на экран.

Файлы группируют двумя способами. При группировке по слою есть папки `routes`, `services`, `repositories`. При группировке по функции есть папки `tickets`, `orders`, и в каждой свои три файла. Первый вариант понятен в маленьком проекте. Второй удобнее в большом: всё для обращений лежит рядом, и команды реже мешают друг другу.

**Типичная ошибка.** Создать слой, который только передаёт вызов дальше. Если service состоит из строк `return self.repo.get(id)`, он пока ничего не даёт. Добавляй слой вместе с ответственностью, а не заранее.

### На собеседовании: слои

**How would you structure a FastAPI application?**

> I separate three responsibilities. Routes handle HTTP: they parse input, call a service and map errors to status codes. Services contain business rules and know nothing about HTTP. Repositories hide data access. Dependencies point in one direction, from routes to repositories. For a small project I keep it simpler, and for a large one I group files by feature.

Интервьюер проверяет, понимаешь ли ты причину деления. Перечисления папок мало, назови пример изменения, которое стало дешевле: правило переиспользует AI-агент, базу меняют без правки правил.

**When is a layered architecture overkill?**

> When there is almost no business logic. For a small CRUD service extra layers only forward calls. I start simple and extract a service when a rule is reused or becomes hard to test.

Этот вопрос отделяет инженера от человека, заучившего схему. Ответ «всегда нужны три слоя» звучит слабее, чем условие, при котором они нужны.

**What is a fat controller?** Так называют обработчик, в котором собрались проверка, правила, запросы и отправка писем. Назови вред: логику нельзя вызвать без HTTP-запроса, поэтому её трудно тестировать и переиспользовать.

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

### Что считать правилом

Проверка входа делится на две части. Форма данных относится к границе API: число ли это, есть ли текст, не слишком ли он длинный. Этим занимается Pydantic. Смысл данных относится к service: существует ли заказ, можно ли по нему открыть ещё одно обращение. Для второй проверки нужны данные магазина, поэтому модель запроса сделать её не может.

Service также задаёт порядок действий. Сначала проверить заказ, затем лимит, затем выбрать очередь и сохранить. Такую последовательность называют use case. Хороший метод читается как описание задачи и назван глаголом: `create_ticket`, `close_ticket`, а не `process`.

Для отказов есть два подхода. Исключение удобно, когда отказ прерывает весь сценарий. Возврат `None` подходит, если отсутствие результата нормально и вызывающий код его ждёт. Главное не смешивать: метод, который в одном случае возвращает `None`, а в другом бросает ошибку по той же причине, вынуждает проверять оба варианта.

Когда отказов становится много, обработчики заполняются одинаковыми `try/except`. FastAPI позволяет один раз связать своё исключение с кодом ответа через `app.exception_handler`. Подробно это разбирается на Advanced, на собеседовании достаточно знать о такой возможности.

### На собеседовании: services

**What is the responsibility of a service layer?**

> It implements use cases and business rules. It coordinates repositories and external clients, decides what is allowed, and raises domain errors. It should not depend on the web framework, so I can call it from an API route, a background worker or a test.

**Where do you put validation?**

> Shape validation belongs to the API boundary, and Pydantic does it. Business validation belongs to the service, because it needs data and rules. A database constraint is the last line of defence.

Сильный ответ упоминает все три уровня. Уточнение обычно такое: зачем проверять в service, если есть ограничение в базе? Затем, что service даёт понятную причину отказа, а база защищает от гонки и от кода, который обошёл service.

**How do you return an error from a service to the client?** Объясни путь: service бросает собственное исключение, route переводит его в код ответа. Ловушка здесь в `HTTPException` внутри service: ответ покажет, понимаешь ли ты границу слоёв.

**How would an AI agent use this service?**

> Its tool calls the same service method as the API route. The rules stay in one place, so the agent cannot open more tickets than a customer could. The tool converts a domain error into a message the model can understand.

Этот ответ связывает архитектуру с целью курса. Он показывает, зачем service отделён от HTTP: у приложения появился второй способ вызова.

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

### Что даёт замена хранилища

Польза видна в тесте. Чтобы проверить правило, базу поднимать не нужно: service получает простой объект с теми же методами.

```python
class LimitService:
    def __init__(self, repo, limit: int) -> None:
        self.repo = repo
        self.limit = limit

    def can_open(self, order_id: int) -> bool:
        return self.repo.count_open(order_id) < self.limit

class FakeRepository:
    def __init__(self, count: int) -> None:
        self.count = count

    def count_open(self, order_id: int) -> int:
        return self.count

for count in [0, 1, 2, 3]:
    print(count, LimitService(FakeRepository(count), limit=2).can_open(41))
```

```text
0 True
1 True
2 False
3 False
```

Четыре случая проверены без базы и сервера. Python не требует, чтобы `FakeRepository` наследовал настоящий класс: важно наличие метода. Этот подход называют duck typing. Описать такой договор типом помогает `Protocol`, он будет на Advanced.

Методы repository называй по смыслу запроса: `count_open`, `find_by_email`. Универсальный метод `query(sql)` раскрывает устройство базы и сводит пользу слоя к нулю. Возвращать лучше объекты приложения, а не строки таблицы или ответ драйвера.

Есть и обоснованная критика. ORM уже скрывает часть SQL, и repository над ней иногда повторяет те же вызовы. Для простого CRUD многие команды работают с session прямо в service. Repository оправдан, когда запросы сложные, повторяются или нужно подменять хранилище в тестах.

### На собеседовании: repositories

**What is the repository pattern and why use it?**

> A repository is an object that hides data access behind methods named in domain terms. The service asks for open tickets and does not care whether they come from PostgreSQL or an API. It keeps queries in one place and makes business rules easy to test with a fake.

**What are the downsides?**

> It is an extra layer. With a good ORM a thin repository may only duplicate its methods. I use it when queries are complex or shared, not by default.

Готовность назвать недостаток почти всегда усиливает ответ.

**Should a repository commit the transaction?** Частое уточнение. Если каждый метод сохраняет сам, две операции нельзя объединить в одну транзакцию. Поэтому границу обычно задаёт service или код запроса. Тема раскрывается в занятии 07.

**What is the difference between a repository and an ORM?** ORM связывает классы с таблицами и работает с любыми данными. Repository принадлежит твоему приложению и содержит только нужные ему запросы. ORM обычно используют внутри repository.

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

### Dependency injection без фреймворка

Dependency injection означает, что объект получает готовые зависимости снаружи, а не создаёт их сам. Фреймворк для этого не обязателен. Вызов `TemplateService(repo)` уже injection через конструктор. Если бы service сам создавал repository внутри `__init__`, подменить его в тесте было бы трудно.

Inversion of control шире: управление вызовами отдаётся фреймворку. FastAPI сам решает, когда вызвать обработчик и его зависимости. DI служит одним из способов такой организации.

У `Depends` три важных свойства. Зависимости вложены друг в друга, и FastAPI разрешает их от внутренних к внешним. Результат запоминается на время одного запроса. Зависимость с `yield` умеет освободить ресурс после работы.

```python
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

def get_connection() -> Iterator[str]:
    print("open")
    yield "connection"
    print("close")

Connection = Annotated[str, Depends(get_connection)]

def get_users(connection: Connection) -> str:
    return f"users via {connection}"

def get_orders(connection: Connection) -> str:
    return f"orders via {connection}"

@app.get("/summary")
def summary(
    users: Annotated[str, Depends(get_users)],
    orders: Annotated[str, Depends(get_orders)],
) -> list[str]:
    print("handler")
    return [users, orders]

client = TestClient(app)
print(client.get("/summary").json())
app.dependency_overrides[get_connection] = lambda: "fake"
print(client.get("/summary").json())
```

```text
open
handler
close
['users via connection', 'orders via connection']
handler
['users via fake', 'orders via fake']
```

Соединение понадобилось двум зависимостям, но открылось один раз. Код после `yield` выполнился после обработчика. Если обработчик упадёт с ошибкой, закрытие всё равно нужно, поэтому настоящий ресурс оборачивают в `try/finally` или `with`.

Во втором запросе сработал `dependency_overrides`. Мы заменили только соединение, остальная цепочка осталась настоящей. Именно поэтому зависимости удобнее импорта глобального объекта: замену делают в одном месте, не трогая код приложения.

Повтор внутри запроса отключают через `Depends(get_connection, use_cache=False)`. Это нужно редко, например когда каждому получателю требуется отдельный объект.

Зависимость не обязана возвращать полезное значение. Проверку доступа подключают ко всему набору адресов через параметр `dependencies` у `APIRouter`. Так запрет нельзя забыть в новом обработчике.

### На собеседовании: Depends

**What is dependency injection and why is it useful?**

> An object receives its dependencies from outside instead of creating them. It lowers coupling and makes testing easier, because I can pass a fake. It also puts object creation in one place.

**How does dependency injection work in FastAPI?**

> I declare a parameter with Annotated and Depends. For each request FastAPI builds the dependency graph, calls the functions in order, reuses results within the request and passes them to the handler. A dependency can use yield to clean up resources. In tests I replace any of them with dependency_overrides.

Это вопрос из банка программы. Произнеси ответ вслух и уложись в сорок секунд. Чаще всего забывают область действия кеша: он живёт в пределах запроса, а не всего приложения.

**How is it different from importing a global object?**

> A global works, but it is created at import time, shared by everything and harder to replace in tests. A dependency makes the need explicit in the signature and has a clear lifetime.

**How would you share one database engine but use a new session per request?** Engine создают один раз на процесс, а зависимость с `yield` открывает session на каждый запрос. Вопрос проверяет, различаешь ли ты время жизни объектов.

**Can a dependency be a class?**

> Yes. Depends accepts any callable, and calling a class creates an instance. FastAPI reads the constructor parameters the same way as function parameters.

Пример полезного класса: параметры страницы `limit` и `offset`, которые повторяются в нескольких списках. Их описывают один раз, а обработчик получает готовый объект.

**Should dependencies be async?** Обычную функцию FastAPI выполняет в отдельном потоке, чтобы она не задержала event loop. Async-функция выполняется прямо в нём, поэтому внутри нельзя вызывать медленный синхронный код. Для простого создания объекта подойдёт любой вариант, для работы с async-клиентом базы нужен async.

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

### Откуда берутся значения

Один и тот же код должен работать на компьютере, тестовом стенде и сервере. Различается только окружение. Удобная проверка: можно ли прямо сейчас открыть репозиторий для всех, не раскрыв ни одного ключа? Если нет, настройки смешаны с кодом.

Не всякая константа относится к настройкам. Число символов в номере обращения определяет формат данных и должно жить в коде. Адрес базы, лимиты и ключи меняются между окружениями, им место в конфигурации.

Секреты требуют отдельной осторожности. Они не должны попадать в git, логи и сообщения об ошибках. Pydantic предлагает тип `SecretStr`: при печати он показывает звёздочки, а значение выдаёт только метод `get_secret_value()`. На сервере секреты обычно передаёт платформа или отдельное хранилище. Файл `.env` удобен для разработки, но это просто текст на диске.

Настройки читают один раз при запуске. Приложение с неправильным адресом должно упасть сразу и назвать поле. Такой подход называют fail fast. Хуже, когда ошибка проявится ночью на первом редком запросе.

### На собеседовании: configuration

**How do you manage configuration and secrets?**

> Configuration comes from environment variables, and pydantic-settings validates it at startup. Secrets never go to git: locally I use an ignored .env file, in production a secret manager or platform variables. If a required value is missing, the app fails fast.

**What would you do if a key was committed to git?**

> Revoke and rotate it first. Removing the file is not enough, because the key stays in the history and may already be copied. Then I clean the history if needed and add secret scanning.

Порядок действий здесь важнее всего. Кандидаты часто начинают с чистки истории, хотя украденным ключом уже могут пользоваться.

**Why validate settings if they are just strings?** Потому что строка `"false"` в условии истинна, а число из окружения нельзя сравнить с `int`. Преобразование в одном месте убирает такие ошибки.

**What is the difference between build-time and runtime configuration?**

> Build-time values are fixed when the artifact is created. Runtime values are read when the app starts. I keep one build for all environments and change only runtime configuration, so what I tested is what I deploy.

Если для каждого окружения собирать отдельную версию, проверенный вариант и рабочий окажутся разными программами.

## Рассказ об архитектуре проекта

Просьба «расскажи о своём проекте» звучит почти на каждом собеседовании. Удобная структура ответа: задача, путь одного запроса, решение с обоснованием, известное ограничение.

> I built a support assistant API for an online store. A request to create a ticket goes through a route that validates the body, then a service that checks the order and the ticket limit, and then a repository that stores it. I separated the service so that an AI agent can use the same rules without HTTP. Dependencies are wired with Depends, so in tests I replace the storage. The current limitation is in-memory storage, and moving it to PostgreSQL changes only the repository.

В рассказе есть конкретный запрос и причина решения. Отрепетируй его до полутора минут. Затем подготовь ответы на три вероятных продолжения: что ты сделал бы иначе, что сломается при росте нагрузки, как это протестировано.

Не говори «we used clean architecture», если не готов объяснить каждое слово. Точное описание трёх слоёв убедительнее громкого названия.

## Практика

За 10 минут раздели обработчик на слои, не меняя ответы API. Прежние `main.py` и `api.py` в проекте `support-assistant` переименуй, например в `old_queue.py` и `old_api.py`. Сохрани этот код как новый `main.py`.

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

orders = {41: "paid", 42: "cancelled", 43: "shipped"}
tickets: list[dict[str, str | int]] = []
app = FastAPI()

class TicketCreate(BaseModel):
    order_id: int
    text: str = Field(min_length=1)

@app.post("/tickets", status_code=201)
async def create_ticket(body: TicketCreate) -> dict[str, str | int]:
    if body.order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    if len([t for t in tickets if t["order_id"] == body.order_id]) >= 2:
        raise HTTPException(status_code=409, detail="Too many tickets")
    queue = "manual" if orders[body.order_id] == "cancelled" else "auto"
    number = f"T{len(tickets) + 1}"
    tickets.append({"id": number, **body.model_dump(), "queue": queue})
    return tickets[-1]
```

1. За шесть минут вынеси хранение в `repository.py`, а правила и два своих исключения в `service.py`. Импортов из `fastapi` в них быть не должно. Лимит service получает в конструкторе.
2. За четыре минуты собери слои через `Depends` и переведи исключения в 404 и 409.

Проверка `check.py` одинакова до и после.

```python
from fastapi.testclient import TestClient

from main import app

with TestClient(app) as client:
    for order_id in [42, 99, 41, 41, 41]:
        body = {"order_id": order_id, "text": "Где чек?"}
        response = client.post("/tickets", json=body)
        data = response.json()
        print(response.status_code, data.get("queue", data.get("detail")))
```

```text
201 manual
404 Order not found
201 auto
201 auto
409 Too many tickets
```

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
