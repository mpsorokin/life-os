---
id: python-ai-02-advanced-python-intermediate
title: '02. Advanced Python — Intermediate'
description: 'Как превратить словари в модели заказов и обращений, выделить правила очереди и добавить журналирование через декоратор.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - dataclasses
  - decorators
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

В первой версии AI Customer Support Assistant v1 очередь складывала идентификаторы обращений в группы. Теперь магазин хочет видеть в журнале число групп после каждой обработки. Одновременно команда поддержки просит выделить отдельное правило для отменённых заказов. Если добавить обе правки в цикл, при следующем изменении правил придётся снова разбираться во всех ветках сразу.

Разделим задачу на данные, решения и наблюдение за результатом. Заказ и обращение станут объектами с именованными полями. Правило маршрутизации получит собственный метод. Журнал разберём на примере декоратора, который не меняет саму функцию. Проверим рефакторинг на тех же шести обращениях. Слово Advanced входит в название темы, а на первом проходе достаточно уметь написать эти компоненты и объяснить порядок их вызовов.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–14  | Classes                  |
| 14–21  | Type hints               |
| 21–29  | Dataclasses              |
| 29–37  | Inheritance              |
| 37–45  | Decorators               |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Как отличить отсутствующий ключ словаря от ключа со значением `None`?
2. Почему у двух вызовов функции может оказаться общий список ошибок?
3. Как проверить текст обращения до вызова `strip`?
4. Где перехватить `ValueError`, чтобы шестое обращение попало в очередь даже после ошибки пятого?

## Classes и состояние экземпляра

Класс описывает, какие операции доступны объекту. Экземпляр хранит данные конкретного случая. Представь, что магазин ограничивает число автоматических ответов в одном диалоге. Лимит можно задать при создании объекта, а число уже отправленных ответов меняется после каждого успешного вызова. Состояние двух диалогов должно оставаться независимым.

В TypeScript ты привык к `constructor` и `this`. При обычном создании экземпляра Python вызывает `__init__` для его инициализации. Метод получает текущий экземпляр первым параметром, который по соглашению называют `self`. При вызове через точку Python подставляет этот аргумент сам. В теле метода доступ к полям записывается явно через `self`.

```python
class ReplyBudget:
    def __init__(self, limit: int) -> None:
        self.limit = limit
        self.used = 0

    def reserve(self) -> bool:
        if self.used >= self.limit:
            return False
        self.used += 1
        return True

first = ReplyBudget(1)
second = ReplyBudget(1)
print(first.reserve(), first.reserve())
print(first.used, second.used)
```

```text
True False
1 0
```

Первый вызов разрешил отправку и увеличил счётчик. Второй обнаружил исчерпанный лимит и вышел до изменения состояния. У второго диалога по-прежнему ноль отправок. Выражение `first.reserve()` в этом примере можно прочитать как `ReplyBudget.reserve(first)`. Так легче понять, почему в объявлении есть параметр, хотя внутри круглых скобок при вызове пусто.

**Типичная ошибка.** Записать в `__init__` просто `used = 0`. Это локальная переменная функции. При следующем обращении к `self.used` интерпретатор не найдёт соответствующий атрибут и вызовет `AttributeError`. Если поле нужно между вызовами методов, создай его на экземпляре.

### Методы разных видов

Обычный метод работает с экземпляром. `@classmethod` получает сам класс и часто служит дополнительным способом создания объекта. `@staticmethod` не получает ни того, ни другого, это обычная функция внутри класса. `@property` позволяет читать вычисляемое значение как поле, без скобок.

```python
class Money:
    def __init__(self, cents: int) -> None:
        self.cents = cents

    @classmethod
    def from_text(cls, text: str) -> "Money":
        return cls(round(float(text) * 100))

    @property
    def label(self) -> str:
        return f"{self.cents / 100:.2f} EUR"

    def __eq__(self, other: object) -> bool:
        return isinstance(other, Money) and self.cents == other.cents

price = Money.from_text("12.5")
print(price.label, price == Money(1250))
```

```text
12.50 EUR True
```

Методы с двойным подчёркиванием связывают класс с синтаксисом языка. `__eq__` отвечает за `==`, `__len__` за `len()`, `__repr__` за вид объекта при отладке. Без `__eq__` два разных объекта считались бы неравными, даже если суммы совпадают. Если определить только `__eq__`, объект перестанет быть hashable и не подойдёт как ключ словаря.

### Атрибут класса и атрибут экземпляра

Значение, объявленное прямо в теле класса, общее для всех объектов. Для константы это удобно. Для списка опасно: все экземпляры будут дополнять один и тот же. Изменяемое состояние создавай в `__init__` через `self`.

Скрытых полей в Python нет. Имя с подчёркиванием, `self._used`, сообщает коллегам: не трогай снаружи. Это соглашение, а не запрет, в отличие от `private` при проверке типов в TypeScript.

Класс нужен, когда данные и правила живут вместе и есть состояние. Если класс состоит из `__init__` и одного метода, часто хватит функции.

### На собеседовании: классы

**What does self refer to?**

> It is the instance the method was called on. Python passes it automatically as the first argument when I call a method through an object.

**What is the difference between a class attribute and an instance attribute?**

> A class attribute is shared by all instances. An instance attribute belongs to one object. A mutable class attribute, such as a list, is a common bug, because every instance changes the same list.

**What is the difference between classmethod and staticmethod?**

> A class method receives the class and is often used as an alternative constructor. A static method receives nothing and is just a function grouped with the class.

**What are dunder methods?** Приведи два примера и пользу: `__repr__` помогает в журнале, `__eq__` позволяет сравнивать объекты в тестах. Перечислять десяток имён не нужно.

**How do you make an attribute private in Python?**

> There is no real private access. A single underscore is a convention for internal use. A double underscore triggers name mangling, which helps to avoid clashes in subclasses, but it is not a security feature.

**When would you use a property?**

> When a value is computed or must be validated, but should read like a field. I avoid heavy work inside a property, because the caller does not expect a slow operation from attribute access.

Например, запрос к базе внутри `ticket.owner` выглядит как чтение поля, а стоит десятки миллисекунд. Для такой операции честнее метод с глаголом в имени.

## Type hints и договор функции

Аннотации фиксируют ожидаемые типы аргументов и результата. После имени параметра указывают тип, после стрелки — тип возвращаемого значения. Запись `list[str]` описывает список строк, а `dict[int, list[str]]` связывает целочисленный номер заказа со списком идентификаторов. Читай вложенную запись изнутри наружу. Сначала определи, что хранится в одной группе, затем назови ключ группы.

В TypeScript тип результата поиска часто включает `undefined`. В Python отсутствие найденного объекта можно выразить через `None`. Сигнатура `str | None` обещает либо строку, либо отсутствие результата. Такая аннотация сама по себе не делает аргумент необязательным при вызове. Для этого в объявлении потребуется значение по умолчанию.

```python
def first_reply(replies: list[str]) -> str | None:
    if not replies:
        return None
    return replies[0]

def display(reply: str | None = None) -> str:
    if reply is None:
        return "pending"
    return reply.upper()

print(display(first_reply(["sent"])))
print(display(first_reply([])), display())
```

```text
SENT
pending pending
```

В первой строке вывода функция получила непустой список, извлекла строку и передала её дальше. Во второй строке два разных вызова дали одинаковый результат. В одном случае значение `None` пришло от поиска, в другом использовалось значение по умолчанию. После раннего выхода из `display` статический анализатор может сузить тип оставшегося значения до `str`. Этот приём называется type narrowing.

**Типичная ошибка.** Считать, что интерпретатор автоматически проверяет аргументы по аннотациям или преобразует `"41"` в число. Обычная функция Python этого не делает. Проверяй данные из внешнего источника на входе. После проверки используй точные типы, чтобы редактор мог предупредить о передаче строки туда, где ожидается номер заказа.

### Точные типы вместо общих

Тип `str` для статуса допускает любую опечатку. `Literal` перечисляет разрешённые значения, как union строк в TypeScript. Запись `tuple[int, Queue]` описывает пару с известными типами на каждой позиции.

```python
from typing import Literal

Queue = Literal["auto", "manual"]

def split(rows: list[tuple[int, Queue]]) -> dict[Queue, list[int]]:
    result: dict[Queue, list[int]] = {"auto": [], "manual": []}
    for order_id, queue in rows:
        result[queue].append(order_id)
    return result

print(split([(41, "auto"), (42, "manual"), (43, "auto")]))
```

```text
{'auto': [41, 43], 'manual': [42]}
```

Если написать `"manul"`, анализатор покажет ошибку до запуска. `tuple[int, ...]` означает кортеж из любого количества чисел, а `tuple[int, str]` ровно из двух значений.

`Any` отключает проверку: с таким значением разрешено всё. `object` принимает любое значение, но требует проверить тип перед использованием. Это близко к `any` и `unknown` в TypeScript. Для словаря с известными ключами есть `TypedDict`, он описывает форму JSON без создания класса.

Проверяют аннотации отдельной программой, например mypy или Pyright. Запускай её в CI: сам Python ошибку в типах не заметит.

### На собеседовании: типы

**Does a type hint validate input at runtime?**

> No. Python stores annotations but does not enforce them. A static checker such as mypy or Pyright finds mistakes before running. For external data I validate explicitly, for example with Pydantic.

Pydantic и FastAPI читают аннотации сами, поэтому там проверка происходит. Это частая путаница: проверяет библиотека, а не язык.

**What are the benefits of type hints in a large project?**

> They document the contract, improve autocomplete, make refactoring safer and catch None-related bugs early. The cost is some extra writing, and complex types can hurt readability.

**What is the difference between Optional and a default value?**

> str | None says that None is a valid value. A default value makes the argument optional in a call. These are independent: a parameter can accept None and still be required.

**What does Any do, and why should you limit it?**

> Any turns off checking for a value and everything derived from it. One Any at the boundary can spread through the code. I convert external data to a precise type as early as possible.

### Аннотации коллекций в параметрах

Для параметра выбирай самый общий тип, которого хватает функции. Если она только перебирает значения, подойдёт `Iterable[str]` из `collections.abc`: вызывающий код сможет передать список, множество или generator. Для результата, наоборот, указывай точный тип, например `list[str]`. Так функцию проще использовать, а результат предсказуем.

## Dataclasses и поля модели

У заказа есть номер и статус. Если написать обычный класс, придётся перечислить поля в параметрах и затем присвоить каждое значение атрибуту. Декоратор `@dataclass` из стандартной библиотеки читает аннотации полей и по умолчанию генерирует методы инициализации, строкового представления для отладки и сравнения на равенство. Получается обычный класс Python, в который можно добавлять собственные методы.

В TypeScript объявление `interface` описывает форму объекта для проверки типов. Dataclass существует во время выполнения. Можно создать экземпляр, вызвать его метод и сравнить два экземпляра. Для примера возьмём черновик ответа. Оператор добавляет к нему причины, по которым перед отправкой нужна ручная проверка.

```python
from dataclasses import dataclass, field

@dataclass
class Draft:
    ticket_id: str
    reasons: list[str] = field(default_factory=list)

    def needs_review(self) -> bool:
        return bool(self.reasons)

a = Draft("T8")
b = Draft(ticket_id="T8")
print(a == b, a is b)
a.reasons.append("refund")
print(a)
print(a == b, b.needs_review())
```

```text
True False
Draft(ticket_id='T8', reasons=['refund'])
False False
```

В начале у двух экземпляров одного класса совпадают все сравниваемые поля. Сгенерированный `__eq__` считает их равными. Оператор `is` проверяет, один ли это объект. После изменения первого черновика списки различаются, поэтому равенство пропадает. Второй черновик остаётся без причин для проверки.

Параметр `default_factory` принимает функцию, которую можно вызвать без аргументов. Когда вызывающий код пропускает `reasons`, сгенерированный `__init__` вызывает `list` и получает отдельный пустой список. Передаём саму функцию без скобок. В простом объявлении сначала располагай обязательные поля, а затем поля со значениями по умолчанию.

**Типичная ошибка.** Указать `reasons: list[str] = []` прямо в теле dataclass. В Python 3.12 такое объявление вызывает `ValueError` уже при обработке класса. Фабрика решает вопрос с отдельными списками. Для проверки содержимого полей по-прежнему нужен явный код, например метод проверки или функция на входе в приложение.

### Неизменяемые модели

Параметр `frozen=True` запрещает менять поля. Такой объект безопасно передавать между частями программы и использовать как ключ. Изменённую копию создаёт `replace`.

```python
from dataclasses import FrozenInstanceError, dataclass, replace

@dataclass(frozen=True)
class Address:
    city: str
    street: str

home = Address("Lyon", "Garden 5")
moved = replace(home, street="River 1")
print(home.street, "|", moved.street)
print(len({home, moved, Address("Lyon", "Garden 5")}))
try:
    home.city = "Paris"
except FrozenInstanceError:
    print("read only")
```

```text
Garden 5 | River 1
2
read only
```

Множество оставило два адреса: третий равен первому. Запрет действует только на сами поля. Если в поле лежит список, его содержимое по-прежнему можно изменить.

Метод `__post_init__` вызывается после заполнения полей и подходит для проверки: например, количество не должно быть отрицательным. Преобразованием типов dataclass не занимается, строка `"5"` в поле `int` так и останется строкой.

### Dataclass, словарь или Pydantic

| Форма       | Когда подходит                                 |
| ----------- | ---------------------------------------------- |
| `dict`      | ключи заранее неизвестны, данные живут недолго |
| `dataclass` | внутренняя модель, данные уже проверены        |
| Pydantic    | данные приходят извне: API, файл, ответ модели |

Обычный порядок в приложении: Pydantic проверяет вход, дальше внутри работают dataclasses или модели базы данных.

### На собеседовании: dataclasses

**What is a dataclass?**

> A normal class with generated methods. The decorator reads annotated fields and creates **init**, **repr** and **eq**. I use it for internal data structures. It does not validate types at runtime.

**Why would you use default_factory for a list field?**

> A plain list default would be shared, so dataclasses reject it with a ValueError. default_factory creates a new list for every instance.

Свяжи ответ с изменяемым аргументом по умолчанию из занятия 01: причина одна и та же.

**When would you choose Pydantic instead?**

> At the boundary of the application, where data is untrusted and I need parsing, validation and clear errors. Inside the domain a dataclass is lighter and has no extra dependency.

**How do you make a dataclass usable as a dictionary key?**

> I declare it with frozen=True. Then it is immutable and gets a hash based on its fields, as long as the fields themselves are hashable. A regular dataclass with equality is not hashable, because its hash could change after I edit a field.

Проверь себя: что будет, если во frozen dataclass положить список? Объект создастся, но `hash()` вызовет `TypeError`.

## Inheritance и замена одного правила

Наследование позволяет определить специализированную версию класса. Производный класс получает доступ к методам базового и может переопределить часть поведения. В TypeScript для этого служит `extends`. В Python имя базового класса указывается в скобках после имени нового класса. Начни с договора, который останется верным для обоих вариантов.

Допустим, обычный магазин передаёт споры оператору, а остальным обращениям разрешает автоматический ответ. У партнёра есть дополнительное ограничение на подарочные карты. Оба правила получают строку с темой обращения и возвращают имя очереди. Код, который показывает результат оператору, может работать с обоими вариантами одинаково.

```python
class Policy:
    def route(self, topic: str) -> str:
        return "manual" if topic == "dispute" else "auto"

class PartnerPolicy(Policy):
    def route(self, topic: str) -> str:
        if topic == "gift":
            return "manual"
        return super().route(topic)

def routes(policy: Policy) -> list[str]:
    return [policy.route(t) for t in ["gift", "dispute", "receipt"]]

print(routes(Policy()))
print(routes(PartnerPolicy()))
```

```text
['auto', 'manual', 'auto']
['manual', 'manual', 'auto']
```

Второй вызов функции получает экземпляр `PartnerPolicy`. Выбор метода зависит от фактического объекта, поэтому сначала выполняется специализированная проверка. В случае подарочной карты метод сразу возвращает ответ. Для спора и чека выражение `super().route(topic)` в этой иерархии передаёт управление методу `Policy`. Изменение общего правила будет видно обеим версиям.

**Типичная ошибка.** В последней строке переопределённого метода вызвать `self.route(topic)`. Поиск снова начнётся с того же метода. Для темы `receipt` это приведёт к повторным вызовам до `RecursionError`. Проверяй как специфическую ветку наследника, так и обычный случай, который должен дойти до базового класса.

### Композиция вместо наследования

Наследование создаёт сильную связь: изменение базового класса затрагивает всех наследников. Если правила нужно сочетать, количество классов растёт: партнёрское, праздничное, партнёрское праздничное. Композиция собирает поведение из частей.

```python
from collections.abc import Callable

Rule = Callable[[str], bool]

def is_dispute(topic: str) -> bool:
    return topic == "dispute"

def is_gift(topic: str) -> bool:
    return topic == "gift"

class Router:
    def __init__(self, manual_rules: list[Rule]) -> None:
        self.manual_rules = manual_rules

    def route(self, topic: str) -> str:
        found = any(rule(topic) for rule in self.manual_rules)
        return "manual" if found else "auto"

shop = Router([is_dispute])
partner = Router([is_dispute, is_gift])
print(shop.route("gift"), partner.route("gift"))
```

```text
auto manual
```

Новое правило добавляется в список, новый класс не нужен. Полезная проверка: наследование описывает отношение «является», композиция описывает «содержит». `PartnerPolicy` является политикой. Маршрутизатор содержит правила.

Наследник должен работать везде, где ждут базовый класс. Это принцип подстановки Лисков. Если базовый метод возвращает имя очереди, а наследник иногда возвращает `None`, общий код сломается, хотя синтаксис верный.

При множественном наследовании порядок поиска метода задаёт MRO, method resolution order. Посмотреть его можно через `PartnerPolicy.__mro__`. `super()` идёт именно по этому порядку. Для договора без реализации есть абстрактные классы и `Protocol`, они относятся к Advanced.

### На собеседовании: наследование

**How does super() help when overriding a method?**

> It calls the next implementation in the method resolution order. I can handle a special case and delegate the rest to the parent, so the common rule stays in one place.

**When do you prefer composition over inheritance?**

> When I need to combine behaviours or replace them at runtime. Inheritance fits a real "is a" relationship with a stable base class. Deep hierarchies are hard to change, so I keep them shallow.

Подкрепи ответ примером: два правила в списке вместо четырёх классов.

**What is polymorphism?**

> Different objects respond to the same call in their own way. My code calls policy.route and does not check which policy it has. In Python the object only needs the right method, inheritance is not required.

## Decorators и журналирование

Декоратор функции получает функцию и возвращает объект, который займёт её место под исходным именем. Для журналирования обычно возвращают другую функцию, обёртку. Запись `@audit` над объявлением `count_open` для простого случая равносильна последующему присваиванию `count_open = audit(count_open)`. В TypeScript похожую конструкцию можно собрать с помощью higher-order function.

Здесь важно различать два момента. Когда Python выполняет определение функции, декоратор создаёт обёртку. Когда обработчик получает новую партию, вызывается уже обёртка. Она передаёт аргументы исходной функции, получает результат, печатает служебную строку и возвращает результат вызывающему коду.

```python
from collections.abc import Callable
from functools import wraps

Counter = Callable[[list[str]], int]

def audit(fn: Counter) -> Counter:
    @wraps(fn)
    def wrapper(states: list[str]) -> int:
        result = fn(states)
        print(fn.__name__, len(states))
        return result
    return wrapper

@audit
def count_open(states: list[str]) -> int:
    return states.count("open")

print(count_open.__name__)
print(count_open(["open", "closed", "open"]))
```

```text
count_open
count_open 3
2
```

Имя `Counter` обозначает конкретный договор вызова. Функция принимает один список строк и возвращает целое число. Обёртка рассчитана именно на такую форму вызова. Декоратор `wraps` переносит метаданные исходной функции, включая имя и документацию, на обёртку. Поэтому первая строка показывает `count_open`. Следующая строка сообщает о трёх проверенных записях, последняя показывает два открытых обращения.

Порядок действий определяет и смысл журнала. Если исходная функция вызовет исключение, исполнение до `print` внутри обёртки не дойдёт. В таком варианте журнал отражает только завершившиеся вызовы. Для подсчёта попыток запись понадобилась бы до обращения к `fn`. Содержимое клиентских сообщений для обоих счётчиков избыточно.

**Типичная ошибка.** Забыть `return result` после печати. Оператор увидит правдоподобный журнал, а вызывающий код получит `None`. Проверь оба возврата. Внешняя функция отдаёт обёртку без вызова, внутренняя отдаёт результат конкретного запуска.

### Closure

Обёртка помнит `fn`, хотя внешняя функция уже завершилась. Функцию вместе с такими запомненными переменными называют closure. В JavaScript ты пользуешься тем же механизмом. Чтобы изменить запомненную переменную, а не создать локальную, в Python нужно объявить её через `nonlocal`.

### Декоратор с параметрами

Если декоратору нужны настройки, появляется ещё один уровень: функция принимает настройки и возвращает сам декоратор. Повторим вызов сервиса при временной ошибке.

```python
from functools import wraps

def retry(times):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except ConnectionError:
                    print("attempt", attempt, "failed")
            raise ConnectionError("no more attempts")
        return wrapper
    return decorator

answers = [False, True]

@retry(times=3)
def call(name):
    if not answers.pop(0):
        raise ConnectionError
    return f"{name} ok"

print(call("crm"))
```

```text
attempt 1 failed
crm ok
```

Читай запись снаружи внутрь: `retry(times=3)` вернул декоратор, он получил `call` и вернул обёртку. `*args` и `**kwargs` позволяют обернуть функцию с любыми параметрами. Повторять стоит только временные ошибки и только безопасные для повтора операции: второе списание денег никому не нужно.

Несколько декораторов применяются снизу вверх. Ближайший к функции оборачивает её первым, а при вызове внешний начинает работу раньше остальных. Поэтому порядок проверки прав и кеширования важен: кеш снаружи отдаст ответ без проверки.

### На собеседовании: декораторы

**What is a decorator?**

> A function that takes a function and returns a replacement, usually a wrapper with extra behaviour. The @ syntax is a shortcut for reassigning the name. Common uses are logging, retries, caching and access checks. In FastAPI, @app.get registers a route.

Интервьюер может попросить написать декоратор на доске. Отработай короткий вариант: внешняя функция, `wraps`, обёртка с `*args, **kwargs`, `return` результата.

**Why use functools.wraps?**

> Without it the wrapped function loses its name, docstring and signature information. That breaks logs, debugging and tools that inspect functions.

FastAPI читает сигнатуру обработчика. Без `wraps` он увидит `*args` и `**kwargs` вместо настоящих параметров.

**When does the decorator run, and when does its wrapper run?**

> The decorator runs once, when the function is defined, usually at import time. The wrapper runs on every call.

### Как рассказать о рефакторинге

> The first version kept tickets as dictionaries and all rules in one loop. I moved the data to dataclasses and the routing rule to a separate policy class. A store-specific policy overrides one case and delegates the rest to the base class. I compared the results of both versions on the same input, so I know the behaviour did not change.

Главная мысль здесь: рефакторинг меняет устройство, но не результат, и это проверено.

**Can you write a decorator that measures time?**

> Yes. The wrapper saves time.perf_counter() before the call, runs the function in a try block and logs the difference in finally, so failed calls are measured too. It returns the original result.

Это частое живое задание. Проговаривай решения по ходу: почему `perf_counter`, зачем `finally`, что вернёт обёртка. Для async-функции такая обёртка не подойдёт: внутри нужен `async def` и `await fn(...)`, иначе измерится только создание корутины.

## Практика

За 10 минут переведи очередь из занятия 01 на типизированные модели в том же проекте `support-assistant`. Входные данные прежние. Старую функцию сохрани для сравнения.

1. За три минуты опиши `Order` и `Ticket` через `@dataclass`. У заказа поля `id: int` и `status: str`, у обращения `id: str`, `order_id: int` и `text: str`. Создай экземпляры из словарей через `Ticket(**row)`.
2. За три минуты создай `RoutingPolicy` с методом `route(self, order: Order) -> str`, который возвращает `auto`. Наследник `StorePolicy` отправляет `cancelled` в `manual`, остальное передаёт базовому методу.
3. За четыре минуты измени обработку партии: доступ через атрибуты, аннотации, политика передаётся аргументом. Возвращай те же три значения.

Вывод `uv run python main.py` с `StorePolicy` не изменился.

```text
{41: ['T1', 'T6'], 43: ['T5']}
['T3', 'T4']
['T2']
```

Подставь `RoutingPolicy`. T2 должен перейти в новую группу заказа 42, а список ошибок остаться прежним. Если он изменился, найди, какое правило попало в проверку входа.

## Что нужно уметь после занятия

- Объяснить роль `self` и создать независимые экземпляры класса.
- Описать аргументы и результат функции с помощью type hints.
- Выбрать поля dataclass и настроить отдельный список для каждого экземпляра.
- Переопределить правило и передать общий случай через `super`.
- Добавить декоратор, сохранив результат вызова и метаданные функции.
- Проверить рефакторинг сравнением результатов на одинаковом входе.

## Контрольные вопросы

1. What is a dataclass?
2. What is a decorator?
3. What does self refer to in an instance method?
4. Does a type hint validate input at runtime?
5. Why would you use default_factory for a list field?
6. How does super() help when overriding a method?
7. When does the decorator run, and when does its wrapper run?
