---
id: python-ai-11-llm-fundamentals-intermediate
title: '11. LLM Fundamentals — Intermediate'
description: 'Как языковая модель выбирает следующий токен, из чего складываются цена и размер запроса и почему уверенный ответ может быть неверным.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - llm
  - tokens
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Backend готов: обращения хранятся в PostgreSQL, отчёт берётся из Redis, доступ проверяется по роли. Осталось главное, ради чего он строился: ответы клиентам. Оператор копирует вопрос в чат с моделью и получает вежливый текст: «Ваш заказ 57 отправлен вчера». Заказа 57 в магазине нет. Модель не обманывала и не сломалась. Она сделала ровно то, для чего создана: написала правдоподобное продолжение.

Прежде чем подключать модель к AI Customer Support Assistant v1, разберёмся, как она работает. Этого хватит, чтобы предсказать стоимость запроса, понять, почему длинный диалог дорожает, и не принять красивую фразу за факт. Формулы attention и устройство инференса оставим для Advanced.

Все примеры обходятся без ключа и без вызова модели. Сам API подключим в занятии 12.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–14  | Как работает LLM         |
| 14–22  | Tokens                   |
| 22–30  | Context window           |
| 30–37  | Temperature и sampling   |
| 37–45  | Hallucinations           |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Почему вызов внешнего сервиса не держат внутри транзакции?
2. Какие данные нельзя брать из кеша перед важным решением?
3. Чем опасен общий ключ кеша для ответа, который зависит от пользователя?
4. Почему проверку прав нельзя доверить инструкции для модели?

## Как работает LLM

Large language model, LLM, получает текст и вычисляет, какой фрагмент вероятнее всего идёт дальше. Она добавляет выбранный фрагмент к тексту и повторяет расчёт. Ответ из трёхсот слов получается за сотни таких шагов. Базы с готовыми ответами внутри нет.

Принцип можно показать без нейросети. Посчитаем, какие слова следуют друг за другом в маленьком тексте, и будем каждый раз брать самое частое продолжение.

```python
from collections import Counter, defaultdict

text = "order is paid . order is shipped . order is paid ."
words = text.split()
following: dict[str, Counter[str]] = defaultdict(Counter)
for current, after in zip(words, words[1:]):
    following[current][after] += 1

word = "order"
answer = [word]
while word != ".":
    word = following[word].most_common(1)[0][0]
    answer.append(word)
print(" ".join(answer))
print(dict(following["is"]))
```

```text
order is paid .
{'paid': 2, 'shipped': 1}
```

Функция `zip` идёт по двум последовательностям сразу и выдаёт пары соседних слов. `defaultdict` создаёт пустой счётчик при первом обращении к ключу. Программа выдала грамотную фразу «order is paid», хотя ничего не знает ни об одном заказе. Она повторила самое частое продолжение.

Настоящая модель отличается двумя вещами. Она учитывает весь предыдущий текст, а не одно слово. Вместо таблицы у неё миллиарды чисел, которые называют параметрами или весами. Архитектура большинства современных LLM называется transformer. Её механизм attention определяет, какие части текста важны для следующего шага. На среднем уровне достаточно этой фразы.

### Откуда берётся поведение

Обучение проходит в несколько этапов. На pre-training модель учится предсказывать продолжение на огромном объёме текста. Так она усваивает язык, факты и приёмы рассуждения. После этого она умеет продолжать текст, но не обязательно отвечать на вопросы. На этапе post-training её обучают следовать инструкциям и предпочитать полезные ответы. Один из известных способов использует оценки людей и называется RLHF.

Когда ты вызываешь модель, веса не меняются. Этот процесс называют inference. Модель не запоминает разговор и не учится на нём во время ответа. Знания обрываются на дате, до которой собраны данные, её называют knowledge cutoff. О заказе, созданном сегодня, модель узнает, только если ты передашь его в запросе.

Есть три способа дать модели нужные сведения. Можно положить их прямо в запрос. Можно найти подходящие документы и добавить автоматически, это RAG из модуля 4. Можно дообучить модель, это fine-tuning. Он меняет стиль и поведение, но плохо подходит для фактов, которые обновляются каждый день.

Некоторые модели перед ответом генерируют рассуждение. Такие модели называют reasoning models. Они лучше решают многошаговые задачи, но отвечают дольше, а токены рассуждения оплачиваются. Для короткого ответа о статусе заказа глубокое рассуждение не нужно.

**Типичная ошибка.** Считать модель базой данных или калькулятором. Точную сумму заказов вычислит SQL, а модель может ошибиться в одной цифре и не заметить этого. Поручай ей язык: понять вопрос, выбрать тему, сформулировать ответ. Расчёты и поиск фактов оставь обычному коду.

### На собеседовании: LLM

**What is a large language model?**

> It is a neural network, usually a transformer, trained on a large amount of text to predict the next token. By repeating this prediction it generates text. After instruction tuning it can follow requests, summarize, classify and write code. It does not look answers up in a database, so its output is plausible but not guaranteed to be true.

Последнее предложение отличает инженера от пользователя. Без него почти наверняка спросят о галлюцинациях.

**What is the difference between training and inference?**

> Training changes the weights and is done once, on many machines. Inference uses fixed weights to generate an answer for each request. The model does not learn from my conversation during inference.

**What is the difference between RAG and fine-tuning?**

> RAG adds relevant documents to the request, so facts can be updated at any time and cited. Fine-tuning changes the model's behaviour, for example tone or format, and is a poor way to store facts that change. For company knowledge I start with a good prompt and RAG.

**How do you choose a model for a feature?**

> I collect real examples and define what a good answer is. Then I compare a few models on quality, latency and cost per completed task. I start with a strong model to see what is possible, and move to a cheaper one only if the quality holds.

Называть «лучшую модель» без задачи не стоит: через полгода список изменится, а способ выбора останется.

**When would you not use an LLM?**

> When a rule or a query gives an exact answer. Calculations, permissions and status changes belong to normal code. An LLM is useful where the input is free text and small variations in the output are acceptable.

Хороший пример из проекта: очередь для отменённого заказа выбирает `StorePolicy`, а не модель. Правило известно заранее, поэтому тратить на него деньги и рисковать ошибкой незачем.

## Tokens

Модель работает не со словами и не с буквами, а с токенами. Токен это фрагмент текста: целое слово, его часть, знак препинания или пробел вместе со словом. Tokenizer разбивает текст на токены и заменяет каждый числом. На выходе происходит обратное преобразование.

Словарь токенов строят по частоте. Один из распространённых алгоритмов, byte pair encoding, начинает с отдельных символов и раз за разом склеивает самую частую соседнюю пару.

```python
from collections import Counter

def merge(tokens: list[str], pair: tuple[str, str]) -> list[str]:
    result: list[str] = []
    i = 0
    while i < len(tokens):
        if tuple(tokens[i : i + 2]) == pair:
            result.append(tokens[i] + tokens[i + 1])
            i += 2
        else:
            result.append(tokens[i])
            i += 1
    return result

tokens = list("low lower lowest")
print(len(tokens))
for _ in range(3):
    pair = Counter(zip(tokens, tokens[1:])).most_common(1)[0][0]
    tokens = merge(tokens, pair)
    print(len(tokens), tokens)
```

```text
16
13 ['lo', 'w', ' ', 'lo', 'w', 'e', 'r', ' ', 'lo', 'w', 'e', 's', 't']
10 ['low', ' ', 'low', 'e', 'r', ' ', 'low', 'e', 's', 't']
8 ['low', ' low', 'e', 'r', ' low', 'e', 's', 't']
```

После трёх склеек частое начало `low` стало одним токеном, а редкие окончания остались разбитыми на символы. Поэтому обычное английское слово занимает один или два токена, а редкая фамилия или артикул распадается на много частей. Русский текст обычно требует больше токенов, чем английский того же смысла: в данных для обучения его меньше.

Из разбиения следует известная слабость. Модель видит слово `strawberry` как несколько фрагментов, а не как буквы, поэтому может ошибиться при подсчёте букв. Для таких задач используют код.

### Токены и деньги

Провайдеры берут плату за токены, причём входные и выходные стоят по-разному. Выходные обычно в несколько раз дороже. Возьмём цены 4 доллара за миллион входных токенов и 20 долларов за миллион выходных. Так в декабре 2026 года стоит Claude Opus 5.6. Перед расчётом бюджета проверь текущую страницу цен.

```python
INPUT_PRICE = 4
OUTPUT_PRICE = 20

def cost(input_tokens: int, output_tokens: int) -> float:
    total = input_tokens * INPUT_PRICE + output_tokens * OUTPUT_PRICE
    return total / 1_000_000

one = cost(input_tokens=1500, output_tokens=300)
print(f"{one:.4f} USD per answer")
print(f"{one * 10_000 * 30:.0f} USD per month")
```

```text
0.0120 USD per answer
3600 USD per month
```

Один ответ стоит чуть больше цента. При десяти тысячах ответов в день месяц обойдётся в 3600 долларов. Половину суммы дают всего 300 выходных токенов. Поэтому ограничить длину ответа часто выгоднее, чем сокращать инструкцию.

Количество токенов влияет и на скорость. Входной текст модель обрабатывает сравнительно быстро, а выходной создаёт по одному токену. Длинный ответ дольше ждать, даже если вопрос короткий.

### Как считать токены

Точное количество знает только tokenizer конкретной модели. У разных моделей результат отличается, даже у одного провайдера. Библиотека `tiktoken` считает токены моделей OpenAI и для Claude даст неверное число. У Anthropic для подсчёта есть отдельный метод API, `count_tokens`. Фактическое число всегда приходит в ответе.

Для грубой оценки английского текста берут около четырёх символов на токен. Для русского их меньше. Такая оценка годится, чтобы заметить слишком длинный диалог, но не для счёта клиенту.

**Типичная ошибка.** Оценивать запрос по словам пользователя. В него входят ещё системная инструкция, история диалога, найденные документы и описания инструментов. Вопрос из пяти слов легко превращается в несколько тысяч входных токенов.

### На собеседовании: tokens

**What is a token?**

> A token is the basic unit a model reads and writes. It can be a word, a part of a word or punctuation. A tokenizer converts text to token ids. Tokens matter because price, speed and the context limit are all measured in them.

**How do you estimate the cost of an LLM feature?**

> I multiply average input and output tokens by their prices and by the number of requests. Then I check the real usage from API responses, because history and retrieved documents often dominate. Output tokens are usually several times more expensive than input tokens.

**How would you reduce the cost?**

> First I measure where the tokens go. Then I limit answer length, trim history, send fewer documents and cache repeated prompt prefixes. A cheaper model is an option for simple tasks, but I check quality on a test set before switching.

Порядок «измерить, сократить, проверить качество» важнее списка приёмов. Кандидат, который сразу предлагает дешёвую модель, рискует услышать: «А как вы узнаете, что ответы не стали хуже?»

**Why can a model fail to count letters in a word?**

> It sees tokens, not characters. The word may be split into a few pieces, so the letters are not directly visible. For exact text operations I use code.

## Context window

Context window это максимум токенов, которые модель способна учесть за один запрос. В него входит всё: инструкция, история, документы, вопрос и сам ответ вместе с рассуждением. У современных моделей окно достигает сотен тысяч или миллиона токенов.

Важно, что модель не хранит диалог между запросами. Чтобы она помнила предыдущие реплики, приложение каждый раз отправляет их снова. Посмотрим, как растёт вход, если инструкция занимает 500 токенов, вопрос 100, а ответ 300.

```python
system, question, answer = 500, 100, 300
history = 0
total = 0
for turn in range(1, 11):
    request = system + history + question
    total += request
    if turn in (1, 10):
        print("turn", turn, "input", request)
    history += question + answer
print("total input", total)
```

```text
turn 1 input 600
turn 10 input 4200
total input 24000
```

Десятый вопрос такой же короткий, как первый, но его вход в семь раз больше. За диалог отправлено 24 000 токенов, хотя сами реплики заняли 4000. Чем длиннее разговор, тем быстрее растёт общая стоимость.

### Почему большое окно не решает всё

Кажется, что можно отправить все документы магазина сразу. Этому мешают три причины. Каждый токен оплачивается при каждом запросе. Ответ начинается позже. И качество может снизиться: среди сотни страниц нужная деталь теряется, особенно если она стоит в середине. Этот эффект исследовали под названием «lost in the middle». Новые модели справляются лучше, но проверять это нужно на своих данных.

Поэтому в запрос кладут не всё доступное, а всё нужное. Отбор содержимого называют context engineering. Это отдельная задача: решить, какие данные, в каком порядке и в каком объёме увидит модель.

### Что делать с длинным диалогом

| Способ         | Как работает                             | Что теряется           |
| -------------- | ---------------------------------------- | ---------------------- |
| Sliding window | отправлять последние сообщения           | начало разговора       |
| Summary        | заменить старую часть кратким пересказом | детали и точные цитаты |
| Retrieval      | хранить всё, находить нужное             | то, что поиск не нашёл |
| Структура      | хранить факты в базе                     | свободный контекст     |

Для поддержки полезно сочетание. Номер заказа, язык и статус лежат в базе и добавляются в каждый запрос. Последние сообщения идут целиком. Старая часть сжимается. Так важный факт не зависит от того, попал ли он в окно.

При обрезке соблюдай порядок ролей. Диалог обычно начинается с сообщения пользователя. Если оставить первым ответ ассистента, API может отклонить запрос, а модель получит ответ без вопроса.

**Типичная ошибка.** Отрезать начало строки или списка без учёта смысла. Вместе со старыми репликами легко потерять системную инструкцию. Храни её отдельно от истории и не включай в обрезку.

### На собеседовании: context window

**What is a context window?**

> It is the maximum number of tokens a model can consider in one request, including instructions, history, documents and the generated answer. If the input does not fit, the API returns an error or the application has to shorten it.

**Does the model remember previous messages?**

> Not by itself. The usual chat API is stateless, so my application sends the history with every request. That is why long conversations become slower and more expensive.

Частая ловушка. Память в чат-приложениях создаёт приложение, а не модель.

**The model supports a million tokens. Why not send all documents?**

> Because of cost, latency and accuracy. Irrelevant text makes it harder to find the right fact. I retrieve the few relevant fragments and keep the source, so the answer can be checked.

**How would you handle a conversation that no longer fits?**

> I keep the system instructions and the latest messages, summarize the older part and store important facts, such as the order id, in structured form. I measure tokens before sending instead of waiting for an error.

## Temperature и sampling

На каждом шаге модель получает не один токен, а вероятности для всех токенов словаря. Дальше из них нужно выбрать. Можно всегда брать самый вероятный, это greedy decoding. Можно выбирать случайно с учётом вероятностей, это sampling.

Temperature меняет форму распределения до выбора. Модель выдаёт оценки, их делят на temperature и превращают в вероятности функцией softmax.

```python
from math import exp

def probabilities(
    scores: dict[str, float], temperature: float
) -> dict[str, float]:
    weights = {w: exp(s / temperature) for w, s in scores.items()}
    total = sum(weights.values())
    return {w: round(value / total, 2) for w, value in weights.items()}

scores = {"paid": 3.0, "shipped": 2.0, "lost": 0.5}
for temperature in [0.2, 1.0, 2.0]:
    print(temperature, probabilities(scores, temperature))
```

```text
0.2 {'paid': 0.99, 'shipped': 0.01, 'lost': 0.0}
1.0 {'paid': 0.69, 'shipped': 0.25, 'lost': 0.06}
2.0 {'paid': 0.53, 'shipped': 0.32, 'lost': 0.15}
```

При 0.2 почти вся вероятность досталась `paid`. При 2.0 распределение сгладилось, и даже `lost` выпадает заметно чаще. Низкое значение делает ответы однообразнее, высокое разнообразнее. Знаний оно не добавляет: если правильное слово получило низкую оценку, temperature его не исправит.

Есть и другие ограничения. Top-k оставляет только k самых вероятных токенов. Top-p, или nucleus sampling, оставляет наименьший набор, сумма вероятностей которого достигает p. Обычно меняют что-то одно, иначе трудно понять, что повлияло на результат.

### Почему ноль не гарантирует одинаковый ответ

При temperature 0 выбор почти детерминирован, но полная повторяемость не обещана. Вычисления идут параллельно на многих устройствах, порядок сложения дробных чисел меняется, и иногда побеждает другой токен. Дальше весь текст идёт по другому пути. Провайдер также может обновить модель.

Поэтому не строй логику на точном совпадении текста. Проверяй структуру и факты, а не строку целиком.

### Что происходит с параметром сейчас

Поведение зависит от модели. Часть новых моделей, прежде всего с рассуждением, не принимает настройки sampling. Например, Claude Opus 5.6 отвечает на `temperature` ошибкой 400. Вместо неё там есть параметр `effort`, который управляет глубиной работы, и сама инструкция. Нужен короткий сухой ответ, напиши об этом в prompt. Нужны разные варианты, попроси три варианта.

На собеседовании полезно знать и понятие, и это изменение. Перед использованием параметра открой документацию выбранной модели.

**Типичная ошибка.** Снижать temperature, чтобы модель перестала придумывать. Она просто будет чаще повторять одну и ту же выдумку. С фактами помогает источник данных, а не настройка случайности.

### На собеседовании: temperature

**What does temperature control?**

> It controls how random the token selection is. A low temperature makes the most likely tokens even more likely, so answers are more consistent. A high temperature gives more variety. It does not make the model more truthful. Some newer reasoning models do not support it, so I check the documentation.

**Is the output deterministic at temperature zero?**

> Almost, but not guaranteed. Parallel floating-point computation and model updates can change the result. My tests check structure and facts, not exact text.

**What is top-p sampling?**

> The model keeps the smallest set of tokens whose total probability reaches p and samples only from it. It cuts off unlikely tokens and adapts to how confident the model is.

**What settings would you use for data extraction?**

> I want consistency, so I would use a low temperature if the model supports it. More important are a clear schema and validation of the result. If a value is missing in the source, the model must be allowed to return null.

Правильный ответ смещает внимание с настройки на схему и проверку. Их разберём в занятии 14.

## Hallucinations

Hallucination это уверенный ответ, который не соответствует фактам или переданному источнику. Модель может придумать номер заказа, цитату, функцию библиотеки или ссылку. По тону такой ответ не отличается от верного.

Причина в самой задаче. Модель обучена продолжать текст правдоподобно, а не проверять его. Если сведений нет, самое вероятное продолжение вопроса «когда отправлен заказ» всё равно выглядит как дата. Добавляют риск устаревшие знания, противоречивые документы, наводящий вопрос и инструкция, которая требует ответить любой ценой.

Полностью устранить галлюцинации нельзя, но их число можно снизить, а оставшиеся поймать. Начнём с проверки обычным кодом. В ответе не должно быть промокодов, которых магазин не выпускал.

```python
import re

KNOWN = {"WELCOME", "SPRING10"}

def unknown_codes(answer: str) -> list[str]:
    found = set(re.findall(r"\b[A-Z]{3,}\d*\b", answer))
    return sorted(found - KNOWN)

print(unknown_codes("Введите SPRING10 при оплате."))
print(unknown_codes("Попробуйте SPRING10 или VIP5000."))
```

```text
[]
['VIP5000']
```

`re.findall` возвращает все фрагменты, подходящие под шаблон: не меньше трёх заглавных латинских букв и, возможно, цифры. Символ `\b` обозначает границу слова. Второй ответ отправлять клиенту нельзя: кода VIP5000 не существует. Проверка простая, зато выполняется мгновенно и не зависит от другой модели.

### Уровни защиты

1. **Данные.** Передай факты в запросе: статус заказа, правила возврата. Это называют grounding, опорой на источник.
2. **Инструкция.** Разреши не знать: «если данных нет, скажи об этом и предложи оператора». Без такого выхода модель заполнит пробел.
3. **Источники.** Попроси указать, из какого документа взят каждый вывод. Затем проверь, что такой документ действительно был в запросе.
4. **Код.** Сравни номера, суммы и ссылки с базой.
5. **Человек.** Возврат денег подтверждает оператор.

Каждый уровень ловит то, что пропустил предыдущий. Чем дороже ошибка, тем больше уровней нужно.

Проверка второй моделью тоже возможна, но у неё те же слабости. Она полезна как дополнительный сигнал, а не как доказательство.

### Факт и источник

Различай два вида ошибок. Ответ может противоречить миру: модель назвала неверную дату выхода Python. Или он противоречит переданному документу: в правилах 14 дней на возврат, в ответе 30. Второй случай легче проверить автоматически, потому что источник у тебя есть. Близость ответа к источнику называют faithfulness или groundedness, её будем измерять в модуле 4.

**Типичная ошибка.** Просить модель «не галлюцинировать» и считать вопрос закрытым. Она не знает, какие её утверждения ложны. Работают конкретные условия: какими данными пользоваться, что делать при их отсутствии и как результат проверит код.

### На собеседовании: hallucinations

**Why do language models hallucinate?**

> They are trained to produce likely text, not to verify facts. When the information is missing, outdated or ambiguous, the most likely continuation may still sound confident. The model has no built-in check against a database.

**How do you reduce hallucinations in production?**

> I ground the answer in retrieved or database facts, allow the model to say it does not know, ask for sources and validate important values in code. For risky actions a person approves the result. I also measure the error rate on a test set, because no single method removes the problem.

Это один из самых частых вопросов на позицию AI Engineer. Структура «данные, инструкция, проверка, человек, измерение» помещается в минуту и показывает системный подход.

**Would a lower temperature solve it?**

> No. It makes the output more consistent, but the most likely answer can still be wrong.

**How would you detect a hallucination automatically?**

> I extract checkable values, such as order ids, amounts and links, and compare them with trusted data. For free text I check whether each claim is supported by the provided source, with a human-labelled sample to verify the checker.

### Как рассказать о выборе модели для проекта

> In my support assistant the model writes text, but it does not decide business rules. Order status and routing come from the database and normal code. I send only the facts needed for the question and the latest messages, so cost and latency stay predictable. Before showing a draft I check that every order number in it belongs to the current customer. The limitation is that free-text claims still need an operator's review.

Этот рассказ отвечает сразу на три вопроса: зачем здесь LLM, где её границы и как ты контролируешь результат. После практики проверка номеров действительно появится в твоём коде. Подготовь продолжение: как измерить, что черновики стали лучше. Для начала подойдёт доля черновиков, которые оператор отправил без правки.

## Практика

За 10 минут добавь в `support-assistant` файл `context.py`. В нём будут две функции, которые понадобятся до и после вызова модели.

1. За шесть минут напиши `trim_history(messages, limit)`. Она оставляет последние сообщения, пока сумма оценок не превышает `limit`, и сохраняет порядок. Результат не должен начинаться с ответа ассистента: такое сообщение тоже убери.
2. За четыре минуты напиши `unknown_orders(answer, allowed)`. Найди номера после слова «заказ» в любой форме и верни отсортированный список тех, которых нет в `allowed`. Подойдёт шаблон `r"заказ\w*\s+(\d+)"` с флагом `re.IGNORECASE`.

Оценку токенов возьми готовой и помести в тот же файл.

```python
def estimate(text: str) -> int:
    return len(text) // 4 + 1
```

Проверка `check_context.py`.

```python
from context import trim_history, unknown_orders

history = [
    {"role": "user", "content": "Где мой заказ 41?"},
    {"role": "assistant", "content": "Заказ 41 оплачен, скоро отправим."},
    {"role": "user", "content": "Когда его отправят?"},
    {"role": "assistant", "content": "Точной даты пока нет."},
    {"role": "user", "content": "А что с заказом 43?"},
]
for limit in [100, 20, 12]:
    kept = trim_history(history, limit)
    print(limit, [message["content"][:5] for message in kept])
print(unknown_orders("Заказ 41 в пути, заказа 57 нет.", {41, 43}))
```

```text
100 ['Где м', 'Заказ', 'Когда', 'Точно', 'А что']
20 ['Когда', 'Точно', 'А что']
12 ['А что']
[57]
```

При лимите 12 ответ «Точной даты пока нет» поместился бы, но без вопроса он бесполезен. Объясни, какой факт пропал при лимите 20 и где его лучше хранить.

## Что нужно уметь после занятия

- Объяснить, как LLM создаёт ответ и чего она не знает.
- Оценить стоимость функции по входным и выходным токенам.
- Объяснить, почему длинный диалог дорожает, и сократить его.
- Описать влияние temperature и границы этого параметра.
- Назвать причины галлюцинаций и уровни защиты от них.
- Проверить факты в ответе модели обычным кодом.

## Контрольные вопросы

1. What is a large language model?
2. What is a token?
3. What is a context window?
4. What does temperature control?
5. Why do language models hallucinate?
6. Does the model remember previous messages?
7. How would you estimate and reduce the cost of an LLM feature?
