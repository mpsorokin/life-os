---
id: python-ai-01-python-core-intermediate
title: '01. Python Core — Intermediate'
description: 'Как собрать очередь обращений магазина на Python, отделить ошибки данных от правил отбора и запустить проект через uv.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - collections
  - uv
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

В магазин пришли два вопроса об одном заказе. Один клиент просит чек, через минуту уточняет адрес доставки. Если записывать сообщения в словарь по номеру заказа, второе сообщение легко затрёт первое. К моменту генерации ответа ассистент уже потеряет часть контекста. Как обнаружить такую ошибку до подключения модели?

Соберём первую версию очереди AI Customer Support Assistant v1. На входе два списка из разных источников, на выходе группы обращений и отчёт о пропущенных записях. Выберем типы для номера заказа и текста, разделим проверку данных и правила магазина, научимся продолжать обработку после ошибки в одной строке. На следующем занятии у записей появятся классы, а к концу модуля эту логику можно будет вызвать из типизированного FastAPI REST API.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–10  | uv и окружение           |
| 10–17  | Types                    |
| 17–27  | Collections              |
| 27–33  | Functions                |
| 33–38  | Comprehensions           |
| 38–45  | Exceptions               |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Как в TypeScript проверить, что значение из JSON действительно строка?
2. Что произойдёт при повторном вызове `Map.set` с тем же ключом?
3. Какой результат вернёт `filter` для пустого массива?
4. Где поставить `try/catch`, чтобы ошибка одного сообщения не прервала цикл?

## uv и окружение проекта

В проекте на TypeScript ты привык искать зависимости в `package.json`, а точные версии в lock-файле. В нашем приложении метаданные проекта и требования к Python живут в `pyproject.toml`. Инструмент uv создаёт проект, подбирает интерпретатор и управляет зависимостями. Файл `uv.lock` фиксирует результат их разрешения. В каталоге `.venv` лежит локальное окружение проекта.

Для примера нужны установленный uv и доступный Python 3.12. Выполни команды из пустого каталога. Флаг `--bare` оставляет минимальный проект, поэтому файл программы создашь сам. Команда `python -c` выполняет строку кода и завершает процесс.

```bash
uv init --bare --python 3.12 support-demo
cd support-demo
uv run python -c "import sys; print(sys.version_info >= (3, 12))"
```

Стандартный вывод программы без служебных сообщений uv.

```text
True
```

При первом запуске `uv run` подготавливает окружение и по умолчанию приводит его в соответствие с проектом. Активировать окружение вручную перед каждой командой не требуется. Чтобы понять, какой Python выполняет программу, посмотри на `sys.executable` внутри запущенного процесса. Это особенно полезно, когда редактор видит установленный пакет, а скрипт из терминала падает на импорте.

**Типичная ошибка.** После `uv init` остаться в родительской папке и запустить скрипт оттуда. Перед запуском проверь, что в текущем каталоге лежит именно нужный `pyproject.toml`. Имя каталога в последней строке приглашения терминала помогает заметить промах.

### Зачем нужны окружение и lock-файл

Два проекта на одном компьютере могут требовать разные версии одной библиотеки. Общая установка сломает один из них. Виртуальное окружение даёт каждому проекту свою папку с пакетами. Удалить её не страшно: `uv sync` соберёт окружение заново.

`pyproject.toml` описывает намерение: «нужна библиотека версии 2 или новее». `uv.lock` записывает точный результат вместе с зависимостями зависимостей. Первый файл правит разработчик, второй создаёт инструмент. В git хранят оба, а `.venv` не хранят. Роли те же, что у `package.json`, `package-lock.json` и `node_modules`.

Команда `uv add httpx` меняет `pyproject.toml`, обновляет lock-файл и устанавливает пакет. Инструменты разработчика добавляют через `uv add --dev pytest`, чтобы не ставить их на сервер.

### На собеседовании: окружение

**Why do you need a virtual environment?**

> It isolates the dependencies of one project from other projects and from the system Python. Two projects can use different versions of the same package, and I can rebuild the environment from the lock file at any time.

**How do you make a Python project reproducible?**

> I pin the Python version, commit pyproject.toml and the lock file, and install exactly from the lock file in CI and production. I never commit the virtual environment itself.

**What is the difference between pip and uv?** `pip` устанавливает пакеты. uv дополнительно создаёт окружение, подбирает Python, ведёт lock-файл и запускает команды. Если в компании другой инструмент, например Poetry, скажи, что идея та же: описание, точные версии, изолированная установка.

## Types и проверка входа

В Python тип есть у каждого значения. Имя переменной можно связать со значением другого типа, и интерпретатор проверит допустимость операции в момент выполнения. Для номера заказа магазин выбрал `int`, для текста обращения подходит `str`, для признака оплаты — `bool`. Дробные величины вроде времени ожидания в секундах можно выразить через `float`. Отсутствие результата обозначим `None`.

В TypeScript после `JSON.parse` тоже нужна проверка данных. В Python начни с `isinstance` для ожидаемого типа, затем проверь смысл значения. Строка из пробелов проходит проверку типа, но клиент ничего не сообщил. Метод `strip` возвращает строку без пробельных символов по краям. Пробелы между словами сохраняются.

```python
raw = "  Send receipt  "
text = raw.strip() if isinstance(raw, str) else ""
attempts = 0
print(repr(raw), repr(text))
print(bool(text), bool(attempts), attempts is None)
print("41" == 41)
```

```text
'  Send receipt  ' 'Send receipt'
True False False
False
```

Функция `repr` показывает кавычки, поэтому видно, где заканчивается строка. Исходная строка сохранила пробелы. Это пример immutable object. Само значение строки изменить нельзя. Для mutable object, например списка, можно добавить элемент и увидеть изменение в том же списке. Повторное присваивание имени допустимо в обоих случаях.

**Типичная ошибка.** Условие `if not attempts` объединяет ноль попыток и отсутствие счётчика. Для магазина это разные состояния. При нуле можно отправлять первый запрос, при неизвестном счётчике придётся уточнить данные. Проверяй отсутствие через `is None`. По той же причине выражение `attempts or 3` неожиданно превратит ноль в три.

### Имена, объекты и копии

Переменная в Python это имя, которое указывает на объект. Присваивание создаёт ещё одно имя, а не копию. Так же ведут себя объекты и массивы в JavaScript.

```python
channels = ["chat"]
alias = channels
copy = channels.copy()
alias.append("mail")
print(channels, copy)
print(alias is channels, copy == channels)

def mark(tags):
    tags.append("vip")
    tags = ["new"]
    return tags

tags = ["paid"]
print(mark(tags), tags)
```

```text
['chat', 'mail'] ['chat']
True False
['new'] ['paid', 'vip']
```

Изменение через `alias` видно в `channels`, потому что список один. Копия осталась прежней. Функция `mark` сначала изменила переданный список, поэтому вызывающий код увидел `vip`. Затем имя `tags` внутри функции стало указывать на новый список, и на внешнюю переменную это не повлияло.

Метод `copy` копирует только верхний уровень. Вложенные списки останутся общими, для полной копии есть `copy.deepcopy`. Подробно память и копирование разбираются на Advanced.

К immutable относятся `int`, `float`, `bool`, `str`, `tuple` и `None`. К mutable относятся `list`, `dict` и `set`. Неизменяемые объекты безопасно передавать в функции и использовать как ключи словаря.

### Истинность и сравнение

В условии ложными считаются `None`, `False`, ноль, пустая строка и пустая коллекция. Отличие от JavaScript: пустой список там истинный, здесь ложный. Запись `if not tickets` поэтому означает «список пуст».

Оператор `==` сравнивает значения, `is` проверяет, что это один и тот же объект. Через `is` сравнивают только с `None`. Проверка `x is 41` может случайно сработать, потому что небольшие числа Python хранит в единственном экземпляре, и сломаться на других значениях.

### На собеседовании: типы и объекты

**How do mutable and immutable objects differ?**

> A mutable object can change after creation, for example a list or a dictionary. An immutable object cannot, for example a string, an integer or a tuple. It matters when an object is shared: if two names point to the same list, a change through one name is visible through the other. Immutable objects are also usually hashable, so they can be dictionary keys.

Это вопрос из банка программы. Определение знают почти все, поэтому сразу добавь последствие: общий список, изменённый внутри функции.

**Is Python pass-by-value or pass-by-reference?**

> Neither term fits exactly. Python passes a reference to the object. If the function mutates the object, the caller sees it. If the function rebinds the name, the caller does not.

**What is the difference between == and is?**

> == compares values, is compares identity. I use is only for None.

**Is Python strongly typed?**

> Yes, it is dynamically but strongly typed. Types are checked at runtime, and Python does not silently combine a string and an integer: "4" + 1 raises TypeError.

Здесь удобно сравнить с JavaScript, где `"4" + 1` даёт `"41"`.

## Collections и выбор формы результата

Список `list` хранит элементы в заданном порядке, допускает повторы и поддерживает изменение. Он подходит для очереди, куда непрерывно добавляются обращения. Кортеж `tuple` тоже сохраняет порядок и допускает повторы, но заменить элемент по индексу или добавить позицию нельзя. Кортеж удобен, когда две позиции имеют устойчивый смысл, например канал и номер диалога. Если внутри кортежа находится список, сам список по-прежнему можно менять.

Множество `set` отвечает на вопрос о принадлежности и хранит только уникальные значения. Порядок обхода множества не гарантирован. Для списка разрешённых статусов это удобно, для восстановления последовательности реплик — рискованно. Пустое множество создают вызовом `set()`. Запись `{}` создаёт словарь.

Словарь `dict` связывает каждый уникальный ключ с одним значением. Как в JavaScript `Map`, по ключу можно получить, заменить или удалить значение. При обходе словаря ты получаешь ключи в порядке вставки. Замена значения существующего ключа не переносит его в конец. Чтобы получить пары, вызови `items()`.

```python
channel, thread = ("chat", 8)
events = ["opened", "reply", "reply"]
events.append("closed")
counts = {}
for event in events:
    counts[event] = counts.get(event, 0) + 1
print(channel, thread, len(set(events)))
print(list(counts.items()))
print("reply" in counts, counts.get("refund"))
```

```text
chat 8 3
[('opened', 1), ('reply', 2), ('closed', 1)]
True None
```

Проследи за первым появлением `reply`. Метод `get` возвращает запасной ноль, затем присваивание создаёт запись со значением один. При следующем появлении ключ уже существует. Сам вызов `get` словарь не меняет. Обращение `counts["refund"]` вызвало бы `KeyError`. Если в словаре допустимо явное значение `None`, отличить его от отсутствующего ключа поможет оператор `in`.

**Типичная ошибка.** Присваивать `events = events.append("closed")` по аналогии с операцией, возвращающей новую коллекцию. Метод меняет список на месте и возвращает `None`. В JavaScript `push` возвращает длину, так что переносить привычку использовать результат вызова тоже опасно.

### Сколько стоит операция

Выбор коллекции влияет на скорость. Проверка `in` для списка просматривает элементы один за другим. Set и dict вычисляют hash и сразу переходят к нужному месту.

| Операция            | list           | set и dict          |
| ------------------- | -------------- | ------------------- |
| `x in data`         | O(n)           | O(1) в среднем      |
| добавить в конец    | O(1) в среднем | O(1) в среднем      |
| получить по индексу | O(1)           | нет индекса         |
| вставить в начало   | O(n)           | нет порядка позиций |

На десяти элементах разница незаметна. Если в цикле по десяти тысячам обращений искать заказ в списке из десяти тысяч, получится до ста миллионов сравнений. Словарь по `id` заменит их десятью тысячами быстрых обращений. Именно поэтому в практике заказы сначала собирают в словарь.

Для очереди с удалением из начала есть `collections.deque`. У списка `pop(0)` сдвигает все остальные элементы.

### Ключи и операции над множествами

Ключ словаря и элемент множества должны быть hashable: их hash не меняется, пока объект существует. Строки, числа и кортежи из таких значений подходят, список нет.

```python
paid = {41, 43, 44}
shipped = {43, 45}
print(sorted(paid & shipped), sorted(paid - shipped))

visits = {("chat", 8): 2}
print(visits[("chat", 8)])
try:
    visits[["chat", 8]] = 1
except TypeError as error:
    print(type(error).__name__)
```

```text
[43] [41, 44]
2
TypeError
```

Оператор `&` находит общие элементы, `-` оставляет те, которых нет справа, `|` объединяет множества. Так за одну строку получают оплаченные, но ещё не отправленные заказы.

Сортируют двумя способами. `sorted(data)` возвращает новый список и принимает любую коллекцию. `data.sort()` меняет сам список и возвращает `None`. Параметр `key` задаёт, по чему сравнивать: `sorted(orders, key=lambda order: order["id"])`.

### На собеседовании: коллекции

**What is the difference between a list and a tuple?**

> Both keep order and allow duplicates. A list is mutable, a tuple is not. I use a list for a changing collection of similar items and a tuple for a fixed group of values, such as a channel and a dialog id. A tuple of hashable values can be a dictionary key.

Ответ «tuple быстрее» звучит слабо. Начни со смысла, а разницу в памяти упомяни, только если спросят.

**How do Python dictionaries work?**

> A dictionary is a hash table. Python computes the hash of the key, finds a slot and compares keys if there is a collision. Lookup, insertion and deletion are O(1) on average. Keys must be hashable, and insertion order is preserved.

Типичное продолжение: что такое collision? Два разных ключа попали в одно место таблицы. Поэтому Python сравнивает не только hash, но и сами ключи.

**How would you remove duplicates and keep the order?**

> list(dict.fromkeys(items)) works, because dictionary keys are unique and keep insertion order. A set would lose the order.

**When would you choose a set over a list?** Когда важны уникальность и быстрые проверки `in`, а порядок не нужен. Пример: набор уже обработанных номеров обращений.

## Functions и границы ответственности

Функцию объявляют через `def`. Отступы определяют тело блока, а `return` завершает вызов и отдаёт значение вызывающему коду. Когда выполнение доходит до конца функции без `return`, результатом становится `None`. Полезно заранее решить, означает ли такой результат допустимое отсутствие данных или ошибку программиста.

У поддержки есть два способа показать сообщение. В карточке нужен короткий фрагмент, в истории переписки нужен полный текст. Вынесем обрезку в функцию с параметром по умолчанию. Звёздочка перед `limit` требует передавать этот параметр по имени. Это позволяет прочесть вызов без перехода к объявлению функции.

```python
def preview(message, *, limit=12):
    clean = message.strip()
    if len(clean) <= limit:
        return clean
    return clean[:limit] + "…"

print(preview("  Refund  "))
print(preview("Order shipped", limit=5))
```

```text
Refund
Order…
```

Срез `[:limit]` включает символы с начала строки до указанной позиции, исключая её. В нашем договоре многоточие добавляется сверх лимита. Если интерфейс отводит ровно пять символов вместе с многоточием, придётся изменить правило. Проверь случай, когда длина равна лимиту. Именно на границе легко получить лишнее многоточие.

**Типичная ошибка.** Завести параметр `errors=[]` и добавлять в него ошибки текущей партии. Python вычисляет значение по умолчанию при выполнении определения функции один раз. Следующая партия может получить старые ошибки. Создавай пустой список внутри функции при каждом вызове или передавай накопитель явно.

### Гибкие аргументы

Иногда число аргументов заранее неизвестно. Параметр `*names` собирает лишние позиционные аргументы в кортеж, `**options` собирает именованные в словарь. При вызове те же знаки работают в обратную сторону и распаковывают коллекцию.

```python
def notify(channel, *names, **options):
    print(channel, names, options)

notify("mail", "anna", "oleg", urgent=True)
settings = {"urgent": False, "retries": 2}
notify("chat", *["ira"], **settings)
```

```text
mail ('anna', 'oleg') {'urgent': True}
chat ('ira',) {'urgent': False, 'retries': 2}
```

Это близко к rest и spread в TypeScript. Приём нужен в обёртках, которые передают аргументы дальше. В обычной функции лучше перечислить параметры явно: тогда редактор подскажет имена, а опечатка сразу вызовет ошибку.

### Области видимости

Python ищет имя по порядку: внутри функции, во внешней функции, в модуле, среди встроенных имён. Порядок запоминают как LEGB: local, enclosing, global, built-in. Присваивание внутри функции создаёт локальное имя, даже если такое же есть в модуле. Поэтому `count += 1` для переменной модуля вызовет `UnboundLocalError`.

Не называй свои переменные `list`, `id` или `type`. Они закроют встроенные функции, и ошибка проявится в неожиданном месте.

Функция с одним результатом и без скрытых изменений называется чистой. Её легко тестировать: одинаковый вход даёт одинаковый выход. Печать, запись в базу и сетевые вызовы держи в отдельных функциях.

### На собеседовании: функции

**Why can a mutable default argument leak data between calls?**

> The default value is created once, when the function is defined. If it is a list and the function appends to it, the next call sees the old items. I use None as the default and create a new list inside.

Почти обязательный вопрос. Будь готов написать исправление: `errors = [] if errors is None else errors`.

**What are \*args and \*\*kwargs?**

> They collect extra positional arguments into a tuple and extra keyword arguments into a dictionary. I use them mostly in wrappers and decorators that pass arguments through.

**What is a lambda?**

> A small anonymous function with a single expression. It is handy as a sort key. If the logic needs a name or several steps, I write a normal function.

## Comprehensions для отбора и преобразования

List comprehension создаёт новый список из элементов перебираемого источника. Прочитай выражение начиная с `for`, затем посмотри на условие `if` и только потом на выражение слева. Для каждого прошедшего проверку элемента вычисляется одно выходное значение. В TypeScript такую задачу часто решает цепочка `filter` и `map`.

```python
rows = [("chat", " open "), ("mail", "closed"), ("chat", "new")]
states = [state.strip() for channel, state in rows if channel == "chat"]
positions = {state: i for i, state in enumerate(states, start=1)}
print(states)
print(positions)
```

```text
['open', 'new']
{'open': 1, 'new': 2}
```

Цикл распаковывает каждую пару в два имени. Фильтр исключает почту до вызова `strip`. Вторая строка преобразования использует dict comprehension. Функция `enumerate` выдаёт порядковый номер и значение. Начинаем с единицы, потому что позиции увидит оператор. При пустом входе получатся пустой список и пустой словарь.

**Типичная ошибка.** Строить таким способом словарь позиций, когда нужны все вхождения статуса. Повторный ключ сохранит последнюю позицию. Для группировки с накоплением нескольких значений проще написать обычный цикл и явно показать, когда создаётся новая группа.

### Generator expression

List comprehension сразу создаёт весь список. Круглые скобки вместо квадратных дают generator: он вычисляет значения по одному, когда их запрашивают.

```python
amounts = [120, 80, 45]
print(sum(amount for amount in amounts if amount > 50))
print(any(amount > 100 for amount in amounts))
doubled = (amount * 2 for amount in amounts)
print(next(doubled), list(doubled), list(doubled))
```

```text
200
True
240 [160, 90] []
```

Функция `sum` получила числа по одному, промежуточный список не понадобился. `any` остановилась на первом подходящем элементе. Последняя строка показывает ограничение: generator проходят один раз, после этого он пуст. Для файла с миллионом строк такой подход экономит память, для трёх элементов разницы нет.

### На собеседовании: comprehensions

**What are list comprehensions?**

> A concise way to build a list from an iterable, with an optional filter. It replaces a loop with append, or map and filter. I use it for simple transformations. If there are side effects or several conditions, a normal loop is more readable.

Последнее предложение важно: интервьюер проверяет, умеешь ли ты остановиться. Два вложенных `for` с условиями в одной строке трудно читать.

**What is the difference between a list comprehension and a generator expression?**

> A list comprehension builds the whole list in memory. A generator produces items lazily and can be consumed only once. I choose a generator for large data or when I only need a sum or the first match.

## Exceptions и обработка одной записи

При нарушении договора функция может вызвать `raise ValueError`. Например, строка содержит число, но номер заказа должен быть положительным. Решение о дальнейшей судьбе записи принимает вызывающий код. В интерактивной форме можно попросить исправить поле, а при пакетной загрузке стоит запомнить идентификатор ошибки и перейти к следующей строке.

```python
def parse_number(raw):
    number = int(raw)
    if number <= 0:
        raise ValueError("non-positive number")
    return number

for raw in ["7", "0", "bad", "9"]:
    try:
        number = parse_number(raw)
    except ValueError:
        print("skip", raw)
        continue
    print("ok", number)
```

```text
ok 7
skip 0
skip bad
ok 9
```

У нуля преобразование прошло успешно, но сработала проверка диапазона. Для `"bad"` исключение возникло внутри `int`. Оба пути ведут в один обработчик. После `continue` цикл начинает следующую итерацию. В этом примере вход по договору состоит из строк. Если источник допускает `None`, проверь тип до преобразования, иначе `int(None)` вызовет `TypeError`.

**Типичная ошибка.** Поместить весь цикл внутрь одного `try`. После первого исключения управление перейдёт к обработчику за пределами цикла, и до девятки дело не дойдёт. Перехватывай только ожидаемую ошибку возле операции, которую умеешь восстановить. Так опечатка в имени переменной останется видна при отладке.

### Полная форма try

Блок `else` выполняется, если ошибки не было. Блок `finally` выполняется всегда, даже при `return` или новом исключении.

```python
def load(raw):
    try:
        number = int(raw)
    except ValueError:
        print("bad input")
    else:
        print("number", number)
    finally:
        print("done")

load("7")
load("x")
```

```text
number 7
done
bad input
done
```

В `try` оставляют только строку, которая может вызвать ожидаемую ошибку. Работа с результатом уходит в `else`, поэтому её собственный `ValueError` не будет принят за плохой ввод. `finally` освобождает ресурс. Для файлов и соединений удобнее `with`: он закрывает их сам.

### Свои исключения

Собственный класс ошибки создают одной строкой: `class UnknownOrder(Exception): pass`. Вызывающий код сможет отличить неизвестный заказ от плохого текста, не разбирая сообщение. При замене одной ошибки другой пиши `raise UnknownOrder(order_id) from error`: в журнале сохранится исходная причина.

Не перехватывай всё подряд. Запись `except:` поймает даже остановку программы через Ctrl+C. `except Exception` допустим на верхнем уровне, где ошибку записывают в журнал, но не внутри правила.

В Python часто сначала пробуют выполнить действие, а затем обрабатывают ошибку. Подход называют EAFP. Проверка заранее называется LBYL. Для числа из строки надёжнее первый вариант: `int(raw)` сам знает все допустимые формы. Для наличия ключа в словаре обычно понятнее `in` или `get`.

### На собеседовании: исключения

**How do you handle exceptions in Python?**

> I catch specific exceptions close to the operation I can recover from. I keep the try block small, use else for the success path and finally or a context manager for cleanup. Unexpected errors go up and are logged once.

**Where would you catch a ValueError to keep processing a batch?**

> Inside the loop, around one item. If I wrap the whole loop, the first bad item stops the batch. I collect failed ids and report them at the end.

**Why is a bare except dangerous?**

> It hides bugs such as a typo in a name, and it also catches KeyboardInterrupt and SystemExit. The program continues in an unknown state.

### Как рассказать о первом задании

> I built a small batch processor for support tickets. It indexes orders by id in a dictionary, validates each ticket and separates three results: groups for automatic replies, tickets for manual review and invalid ids. One broken ticket does not stop the batch, because the exception is handled per item. Validation is a separate function, so I can test it without the loop.

В рассказе есть выбор структуры данных, обработка ошибок и причина разделения функций. Подготовь ответ на продолжение: что изменится, если обращений станет миллион? Их стоит читать по одному, а не держать все в списке.

## Практика

За 10 минут создай через uv проект `support-assistant` и разбери обращения в `main.py`. Отменённые заказы магазин обрабатывает вручную.

```python
orders = [
    {"id": 41, "status": "paid"},
    {"id": 42, "status": "cancelled"},
    {"id": 43, "status": "shipped"},
]
tickets = [
    {"id": "T1", "order_id": 41, "text": "  Где чек? "},
    {"id": "T2", "order_id": 42, "text": "Верните деньги"},
    {"id": "T3", "order_id": 41, "text": "   "},
    {"id": "T4", "order_id": 99, "text": "Где заказ?"},
    {"id": "T5", "order_id": 43, "text": "Нужен трек"},
    {"id": "T6", "order_id": 41, "text": "Повторите чек"},
]
```

1. За четыре минуты собери словарь заказов по `id` и напиши проверку обращения. Неизвестный заказ и пустой после `strip` текст вызывают `ValueError`.
2. За шесть минут напиши функцию обработки партии. Ошибочные ID попадают в `invalid`, обращения по отменённым заказам в `manual`, остальные в `groups` по номеру заказа. Верни три результата и выведи каждый на своей строке.

Результат команды `uv run python main.py`.

```text
{41: ['T1', 'T6'], 43: ['T5']}
['T3', 'T4']
['T2']
```

Замени текст T2 пробелами. Он должен перейти в `invalid`. Объясни почему.

## Что нужно уметь после занятия

- Создать проект через uv и запустить программу в его окружении.
- Отличить отсутствие значения от нуля и пустой строки.
- Выбрать коллекцию с учётом порядка, повторов и изменяемости.
- Разделить проверку отдельной записи и обработку партии.
- Применить comprehension для отбора и преобразования данных.
- Обработать ошибку одной строки, сохранив остальные результаты.

## Контрольные вопросы

1. What is the difference between a list and a tuple?
2. How do mutable and immutable objects differ?
3. How do Python dictionaries work?
4. What are list comprehensions?
5. Why can a mutable default argument leak data between calls?
6. Where would you catch a ValueError to keep processing a batch?
7. What does uv run do before executing a project command?
