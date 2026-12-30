---
id: python-ai-08-authentication-intermediate
title: '08. Authentication — Intermediate'
description: 'Как хранить пароли, выдавать и проверять JWT, узнавать текущего пользователя и ограничивать доступ по роли в FastAPI.'
language: ru
category: engineering
level: Intermediate
tags:
  - python
  - fastapi
  - security
  - ai-engineer
createdAt: 2026-12-30
updatedAt: 2026-12-30
---

## О занятии

Отчёт по обращениям сейчас открывает любой, кто знает адрес `/report`. Для AI Customer Support Assistant v1 это опасно вдвойне. Скоро ассистент получит инструменты и начнёт действовать от имени пользователя. Если API не знает, кто к нему обратился, он не сможет решить, что этому человеку разрешено.

Решим две задачи. Authentication отвечает на вопрос «кто ты»: пользователь доказывает личность паролем, затем предъявляет токен. Authorization отвечает на вопрос «что тебе можно»: клиент создаёт обращение, а отчёт видит только сотрудник. Первая проверка всегда идёт раньше второй.

Научимся хранить пароли так, чтобы утечка базы не раскрыла их сразу, выдавать JWT, находить текущего пользователя через `Depends` и закрывать адреса по роли.

### На собеседовании: два термина

**What is the difference between authentication and authorization?**

> Authentication verifies who the user is, for example with a password or a token. Authorization decides what this user may do. Authentication comes first. If it fails I return 401, and if the user is known but not allowed I return 403.

Вопрос входит в банк программы и часто открывает тему безопасности. Свяжи определение с кодами ответов: это сразу показывает практику. Удобный пример: пропуск на входе в офис подтверждает личность, а доступ в серверную определяется правами.

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–14  | Password hashing         |
| 14–25  | JWT и сессии             |
| 25–35  | Current user             |
| 35–45  | Basic RBAC               |
| 45–55  | Самостоятельная практика |
| 55–60  | Контрольные вопросы      |

## Active Recall

1. Как FastAPI передаёт результат одной зависимости в другую?
2. Почему у секрета в настройках не должно быть значения по умолчанию?
3. Чем закончится запись второго пользователя с тем же уникальным email?
4. Зачем функции из занятия 02 возвращали другую функцию?

## Password hashing

Пароль нельзя хранить как текст: любой, кто увидит базу, войдёт под чужим именем, а многие люди используют один пароль на разных сайтах. Хранят хеш, результат одностороннего преобразования. Получить из него пароль обратно нельзя, можно только проверить догадку.

Обычная хеш-функция вроде SHA-256 здесь не подходит: она быстрая, и злоумышленник переберёт миллиарды вариантов. Алгоритмы для паролей специально медленные и требуют памяти. Возьмём Argon2 через библиотеку pwdlib: `uv add "pwdlib[argon2]"`.

```python
from pwdlib import PasswordHash

hasher = PasswordHash.recommended()
first = hasher.hash("anna-pass")
second = hasher.hash("anna-pass")

print(first.startswith("$argon2id$"), first == second)
print(hasher.verify("anna-pass", first), hasher.verify("guess", first))
```

```text
True False
True False
```

Один пароль дал два разных хеша. К каждому добавляется случайная соль, поэтому по базе не видно, у кого пароли совпадают. Соль и параметры алгоритма записаны внутри строки, и `verify` берёт их оттуда. Отдельный столбец для соли не нужен.

В Node.js ты мог использовать пакеты `bcrypt` или `argon2`, принцип тот же.

**Типичная ошибка.** Вычислить хеш введённого пароля и сравнить его со строкой в базе. Из-за новой соли они никогда не совпадут. Проверяй только через `verify`.

### Хеширование, шифрование, кодирование

Эти слова путают, хотя задачи у них разные.

| Приём                     | Обратим       | Для чего                        |
| ------------------------- | ------------- | ------------------------------- |
| Encoding, например Base64 | да, без ключа | передать данные в другом виде   |
| Encryption                | да, с ключом  | скрыть данные и потом прочитать |
| Hashing                   | нет           | проверить совпадение            |

Пароль незачем читать обратно, поэтому его хешируют. Если пароли зашифрованы, кража ключа раскрывает их все сразу. Номер паспорта, который нужно показать сотруднику, наоборот, шифруют.

### От каких атак защищает соль

Без соли злоумышленник заранее вычисляет хеши популярных паролей и ищет совпадения в украденной базе. Такие заготовки называют rainbow tables. Уникальная соль делает их бесполезными: перебирать придётся отдельно для каждого пользователя. Соль не секретна, её задача в уникальности.

Pepper добавляет общий секрет, который хранится вне базы. При утечке только базы он усложняет перебор. Это дополнение, а не замена соли.

Стоимость вычисления настраивают. У bcrypt это число раундов, у Argon2 время, память и параллельность. Память важна, потому что видеокарты умеют считать быстро, но память на каждый поток у них ограничена. Когда компьютеры ускоряются, параметры повышают. Метод `verify_and_update` из pwdlib при удачном входе возвращает новый хеш, если старый посчитан со слабыми настройками.

Медленная проверка имеет обратную сторону: вход нагружает процессор. Поэтому количество попыток ограничивают. Простой счётчик на Redis появится в занятии 09.

### На собеседовании: пароли

**How do you store passwords?**

> I store only a salted hash made with a slow algorithm such as Argon2 or bcrypt. The library generates a unique salt and keeps it inside the hash string. On login I verify the password against the stored hash. I never log passwords and never encrypt them instead of hashing.

**Why not SHA-256?**

> It is designed to be fast. An attacker with a GPU can try billions of guesses per second. Password algorithms are slow and memory-hard on purpose.

**What is the purpose of a salt?**

> It makes equal passwords produce different hashes, so precomputed tables do not work and one cracked hash does not reveal the others.

Ловушка: «соль нужно хранить в секрете». Нет, она лежит рядом с хешем. Секретным бывает pepper.

**How do you migrate users from an old weak hash?**

> I cannot recompute the hash without the password. So I verify the old hash at the next successful login and save a new one. Accounts that never log in can be asked to reset the password.

**How would you protect the login endpoint?**

> Rate limiting per account and per address, the same error for every failure, HTTPS, and multi-factor authentication for sensitive roles. I log failed attempts, but never the passwords.

Ограничение только по адресу обходят через множество адресов, а только по учётной записи позволяет намеренно заблокировать чужой вход. Поэтому используют оба счётчика.

### Сброс пароля

Прислать старый пароль сервер не может, он его не знает. Если сайт отправляет пароль письмом, значит, хранит его в обратимом виде. При сбросе пользователь получает одноразовую ссылку со случайным токеном и коротким сроком. В базе хранят хеш этого токена, а после смены пароля завершают остальные сессии.

Ответ на запрос сброса одинаков для существующего и неизвестного email. Иначе форма сброса раскроет то, что скрыла форма входа.

## JWT

После входа не хочется отправлять пароль с каждым запросом. Сервер выдаёт токен, и клиент прикладывает его к следующим запросам. JWT состоит из трёх частей через точку: заголовок, данные и подпись. Подпись вычисляется с секретным ключом сервера. Изменил данные без ключа, и подпись не сойдётся.

Данные внутри токена называют claims. Поле `sub` хранит идентификатор пользователя и должно быть строкой, `exp` хранит время окончания действия. Установи библиотеку командой `uv add pyjwt`, импортируется она как `jwt`.

```python
from datetime import UTC, datetime, timedelta

import jwt

SECRET = "demo-secret-only-for-this-lesson-42"

def issue(user_id: int, minutes: int) -> str:
    expires = datetime.now(UTC) + timedelta(minutes=minutes)
    data = {"sub": str(user_id), "exp": expires}
    return jwt.encode(data, SECRET, algorithm="HS256")

token = issue(7, minutes=30)
print(token.count("."), jwt.decode(token, SECRET, algorithms=["HS256"])["sub"])
print(jwt.decode(token, options={"verify_signature": False})["sub"])

other_key = "another-secret-that-is-long-enough-1"
for value, key in [(issue(7, minutes=-1), SECRET), (token, other_key)]:
    try:
        jwt.decode(value, key, algorithms=["HS256"])
    except jwt.InvalidTokenError as error:
        print(type(error).__name__)
```

```text
2 7
7
ExpiredSignatureError
InvalidSignatureError
```

Вторая строка вывода важнее первой: данные прочитали без ключа. JWT подписан, но не зашифрован. Не клади в него пароль, адрес или номер карты. Просроченный токен и чужая подпись дают разные ошибки, но обе наследуются от `InvalidTokenError`, поэтому достаточно одного `except`.

Список `algorithms` задаёт сервер. Доверять алгоритму, указанному в самом токене, нельзя: его присылает клиент.

Сервер не хранит выданные токены, поэтому проверка быстрая. Обратная сторона: украденный токен работает до конца срока. Срок делают коротким. Отзыв и обновление токенов разберём на Advanced.

**Типичная ошибка.** Вызвать `decode` с `verify_signature: False` в рабочем коде, чтобы «просто достать id». Любой сможет подставить чужой номер. В примере так сделано только для того, чтобы показать открытые данные.

### Что внутри токена

Убедимся, что данные токена может прочитать любой. Вторая часть закодирована в Base64, ключ для этого не нужен.

```python
import base64
import json

import jwt

secret = "demo-secret-only-for-this-lesson-42"
token = jwt.encode({"sub": "7", "role": "reader"}, secret, algorithm="HS256")
header, payload, signature = token.split(".")
padded = payload + "=" * (-len(payload) % 4)
print(json.loads(base64.urlsafe_b64decode(padded)))

forged = base64.urlsafe_b64encode(b'{"sub": "7", "role": "admin"}')
fake = f"{header}.{forged.decode().rstrip('=')}.{signature}"
try:
    jwt.decode(fake, secret, algorithms=["HS256"])
except jwt.InvalidSignatureError:
    print("signature does not match")
```

```text
{'sub': '7', 'role': 'reader'}
signature does not match
```

Подменить роль удалось, а подделать подпись нет. Подпись гарантирует целостность и источник данных, но не их секретность.

Алгоритм HS256 использует один ключ и для подписи, и для проверки. Он подходит, когда токены выдаёт и проверяет одно приложение. RS256 подписывает закрытым ключом, а проверяет открытым. Так удобнее нескольким сервисам: проверить токен могут все, а выпустить только один.

### JWT или серверная сессия

При обычной сессии сервер хранит запись о входе, а клиент получает случайный идентификатор. При JWT состояние лежит в самом токене.

| Критерий            | Session               | JWT                                      |
| ------------------- | --------------------- | ---------------------------------------- |
| Хранение на сервере | нужно                 | не нужно                                 |
| Проверка            | запрос к хранилищу    | проверка подписи                         |
| Немедленный выход   | удалить запись        | нужен отдельный список или короткий срок |
| Где удобно          | сайт с одним сервером | API и несколько сервисов                 |

JWT не безопаснее сессии, у него другие компромиссы. Если выход должен срабатывать мгновенно, сессия проще.

### Где клиент хранит токен

`localStorage` доступен любому скрипту страницы. При XSS, то есть внедрении чужого скрипта, токен украдут. Cookie с флагом `HttpOnly` из JavaScript не читается, `Secure` разрешает отправку только по HTTPS. Зато браузер прикладывает cookie сам, и появляется риск CSRF: чужой сайт может вызвать действие от имени пользователя. Его снижает флаг `SameSite` и отдельный токен в форме.

Срок access token обычно составляет минуты. Чтобы не просить пароль снова, выдают второй токен, refresh token, с большим сроком и строгим хранением. Его замена и отзыв относятся к Advanced.

### На собеседовании: JWT

**How does a JWT-based authentication system work?**

> The user sends credentials, the server verifies them and returns a signed token with the user id and expiration time. The client sends it in the Authorization header. On each request the server checks the signature and expiration, loads the user and then checks permissions. The server does not need to store the token.

Вопрос из банка программы. Структура ответа: вход, выдача, передача, проверка, права. Последний шаг часто забывают.

**Is the data inside a JWT secret?**

> No. It is only encoded and signed. Anyone who has the token can read it, so I never put passwords or personal data there.

**How do you log a user out with JWT?**

> The token stays valid until it expires. I keep access tokens short-lived and revoke the refresh token. If immediate logout is required, I store token ids in a denylist or use server-side sessions.

**Sessions or JWT: which one would you choose?**

> For a classic web app with one backend I would use sessions, because revocation is simple. For an API used by several services or mobile clients, JWT is convenient.

Интервьюер ждёт выбора с условием, а не заявления «JWT современнее».

**What is the difference between HS256 and RS256?**

> HS256 uses one shared secret for signing and verification. RS256 uses a private key to sign and a public key to verify. I choose RS256 when several services verify tokens but only one issues them.

**Where would you store a token in a browser?**

> I prefer an HttpOnly, Secure cookie with SameSite, because JavaScript cannot read it. Then I also think about CSRF. Local storage is simpler, but any injected script can steal the token.

**What happens if the signing key leaks?**

> An attacker can issue a valid token for any user. I replace the key immediately, which invalidates all existing tokens, and investigate the leak.

Замена ключа выводит из системы всех сразу. Чтобы плановая смена проходила незаметно, сервер некоторое время принимает два ключа, а подписывает только новым.

**What is a refresh token and why do you need it?**

> The access token is short-lived, so a stolen one is useful only for minutes. The refresh token lives longer, is sent only to one endpoint and can be revoked. It lets the user stay logged in without entering the password again.

Уточнение обычно такое: почему не сделать один токен на месяц? Потому что украденный токен будет работать месяц, а отозвать его без хранения состояния нельзя.

**Is a signed token enough without HTTPS?**

> No. The signature protects against changes, not against interception. Without HTTPS someone can copy the token and use it as is.

Bearer переводится как «предъявитель»: доступ получает любой, у кого токен на руках. Поэтому его не пишут в журналы и не передают в адресе страницы, который остаётся в истории браузера.

## Current user

Соберём вход и проверку в FastAPI. Клиент отправляет email и пароль на `/login` и получает токен. Дальше он передаёт заголовок `Authorization: Bearer <token>`. Класс `OAuth2PasswordBearer` достаёт токен из заголовка и отвечает 401, если его нет. Название пришло из стандарта OAuth2, сам стандарт сейчас изучать не нужно. Как бонус, на странице `/docs` появится кнопка Authorize.

Сохрани код как `auth_app.py`. Для него нужен пакет `uv add "fastapi[standard]"`.

```python
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.testclient import TestClient
from pwdlib import PasswordHash

SECRET = "demo-secret-only-for-this-lesson-42"
hasher = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")
app = FastAPI()

@dataclass
class User:
    id: int
    email: str
    password_hash: str
    role: str

users = {
    1: User(1, "ira@shop.test", hasher.hash("ira-pass"), "editor"),
    2: User(2, "max@shop.test", hasher.hash("max-pass"), "reader"),
}

@app.post("/login")
def login(
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> dict[str, str]:
    found = [user for user in users.values() if user.email == form.username]
    if not found or not hasher.verify(form.password, found[0].password_hash):
        raise HTTPException(status_code=401, detail="Wrong email or password")
    expires = datetime.now(UTC) + timedelta(minutes=30)
    data = {"sub": str(found[0].id), "exp": expires}
    token = jwt.encode(data, SECRET, algorithm="HS256")
    return {"access_token": token, "token_type": "bearer"}

def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> User:
    try:
        data = jwt.decode(token, SECRET, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = users.get(int(data["sub"]))
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user

CurrentUser = Annotated[User, Depends(get_current_user)]

@app.get("/me")
def read_me(user: CurrentUser) -> dict[str, str]:
    return {"email": user.email, "role": user.role}

client = TestClient(app)

def auth_header(email: str, password: str) -> dict[str, str]:
    form = {"username": email, "password": password}
    token = client.post("/login", data=form).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

if __name__ == "__main__":
    print(client.get("/me").status_code)
    form = {"username": "ira@shop.test", "password": "guess"}
    print(client.post("/login", data=form).json())
    ira = auth_header("ira@shop.test", "ira-pass")
    print(client.get("/me", headers=ira).json())
```

```text
401
{'detail': 'Wrong email or password'}
{'email': 'ira@shop.test', 'role': 'editor'}
```

Проследи цепочку последнего запроса. `oauth2_scheme` достаёт токен, `get_current_user` проверяет подпись и срок, затем находит пользователя. Обработчик получает готовый объект `User` и ничего не знает о токенах. Любой адрес закрывается одним параметром `user: CurrentUser`.

Форма входа отправляется как `data`, а не `json`: так требует `OAuth2PasswordRequestForm`. Поле называется `username`, даже если в нём email.

В Express проверку выносят в middleware, которое дописывает `req.user`. Здесь результат приходит параметром с точным типом, и забыть о нём сложнее.

**Типичная ошибка.** Отвечать «нет такого email» и «неверный пароль» разными сообщениями. По ответам легко собрать список зарегистрированных клиентов. Для обеих причин возвращай один текст и код 401.

### Почему проверка идёт в базу

Подпись доказывает, что токен выдал сервер. Она ничего не говорит о том, что случилось потом: пользователя могли удалить или заблокировать. Поэтому `get_current_user` загружает запись. Это запрос на каждое обращение, зато решение принимается по свежим данным. Если нагрузка велика, запись кешируют на короткое время.

Проверка токена идёт в определённом порядке. Есть ли заголовок. Совпадает ли подпись и разрешён ли алгоритм. Не истёк ли срок. Существует ли пользователь. Любой отказ даёт 401 с одинаковым текстом: подробности помогут только тому, кто подбирает токен.

По стандарту вместе с 401 сервер отправляет заголовок `WWW-Authenticate`, который называет способ входа. В примере его добавляет `OAuth2PasswordBearer`, когда заголовка нет. В своих ответах укажи его через `headers={"WWW-Authenticate": "Bearer"}`.

### OAuth2 и OpenID Connect

Названия легко перепутать. OAuth2 описывает, как приложение получает доступ к чужому API от имени пользователя, не узнавая его пароль. OpenID Connect добавляет поверх него вход: приложение получает подтверждение личности. Кнопка «Войти через Google» использует OpenID Connect.

Наш `/login` берёт из OAuth2 только формат формы и ответа. Полного сценария с перенаправлением на другой сервис в нём нет. Говори об этом прямо, если спросят про `OAuth2PasswordBearer`.

### На собеседовании: текущий пользователь

**How do you protect an endpoint in FastAPI?**

> I write a dependency that reads the bearer token, validates it and returns the current user. Endpoints declare it with Annotated and Depends. For a group of endpoints I attach the dependency to the router, so nobody forgets it.

**What would you check when validating a token?**

> The signature with a fixed list of algorithms, the expiration, and that the user still exists and is active. In a larger system I also check the issuer and audience.

**Why return the same message for a wrong email and a wrong password?**

> Different messages let an attacker find out which emails are registered.

Дополнительный балл даёт замечание о времени ответа. Если для неизвестного email хеш не считается, сервер отвечает заметно быстрее, и адрес всё равно можно угадать. Для выравнивания проверяют пароль по заранее созданному фиктивному хешу.

### Ключ API и пользовательский токен

Не каждый клиент является человеком. Склад, который отправляет статусы заказов, использует API key: длинную случайную строку, выданную программе. У неё нет пароля и формы входа, зато должны быть собственные ограниченные права, владелец и возможность отзыва. Хранят её тоже в виде хеша, а показывают один раз при создании.

**When would you use an API key instead of a user login?**

> For communication between services or scripts, where there is no human to log in. The key identifies the application, has limited permissions and can be revoked. For actions on behalf of a user I still need the user's identity.

### CORS и авторизация

CORS часто принимают за защиту API. Он только указывает браузеру, каким сайтам разрешено читать ответы. Запрос из `curl`, скрипта или другого сервера CORS не остановит. Доступ по-прежнему проверяет код, а не заголовки CORS.

**Does CORS protect my API?**

> No. It is a browser rule about reading cross-origin responses. It does not authenticate anyone, and non-browser clients ignore it.

## Basic RBAC

RBAC (role-based access control) выдаёт права роли, а роль назначает пользователю. Правило «отчёт видят операторы» проще проверять и менять, чем список имён. Напишем функцию, которая принимает нужную роль и возвращает зависимость. Приём знаком по декораторам: внутренняя функция помнит аргумент внешней.

```python
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, HTTPException

from auth_app import CurrentUser, User, app, auth_header, client

def require_role(role: str) -> Callable[[User], User]:
    def check(user: CurrentUser) -> User:
        if user.role != role:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user

    return check

Editor = Annotated[User, Depends(require_role("editor"))]

@app.delete("/articles/{article_id}")
def delete_article(article_id: int, user: Editor) -> dict[str, str]:
    return {"deleted_by": user.email}

print(client.delete("/articles/5").status_code)
reader = auth_header("max@shop.test", "max-pass")
print(client.delete("/articles/5", headers=reader).status_code)
editor = auth_header("ira@shop.test", "ira-pass")
print(client.delete("/articles/5", headers=editor).json())
```

```text
401
403
{'deleted_by': 'ira@shop.test'}
```

Коды различаются по смыслу. 401 означает «я не знаю, кто ты», клиенту стоит войти заново. 403 означает «я тебя знаю, но этого нельзя», повторный вход не поможет.

Роль берётся из хранилища при каждом запросе, а не из токена. Если редактора понизили, запрет сработает сразу. Роль внутри токена действовала бы до конца его срока.

В NestJS то же самое делают guard и декоратор `@Roles()`. В FastAPI отдельного механизма нет, это обычная зависимость.

**Типичная ошибка.** Спрятать кнопку в интерфейсе и считать адрес закрытым. Запрос можно отправить без интерфейса, а AI-агент кнопок вообще не видит. Право проверяет сервер.

### От ролей к правам

Проверка `role == "editor"` быстро становится неудобной. Появится администратор, и условие придётся менять во всех местах. Устойчивее проверять право, а роли сопоставить с наборами прав.

```python
PERMISSIONS: dict[str, set[str]] = {
    "reader": {"article:read"},
    "editor": {"article:read", "article:delete"},
}

def can(role: str, permission: str) -> bool:
    return permission in PERMISSIONS.get(role, set())

print(can("editor", "article:delete"), can("reader", "article:delete"))
print(can("unknown", "article:read"))
```

```text
True False
False
```

Неизвестная роль получает пустой набор и отказ. Правило «запрещено всё, что не разрешено» называют deny by default. Обратная схема опасна: забытая роль открыла бы доступ.

RBAC отвечает на вопрос «может ли оператор читать отчёты». Он не отвечает на вопрос «может ли Анна читать именно это обращение». Во втором случае решение зависит от владельца записи. Модель, которая учитывает свойства пользователя, записи и обстоятельств, называется ABAC.

### Чужие записи

Самая частая ошибка доступа в API: пользователь вошёл, меняет номер в адресе и видит чужие данные. Её называют IDOR или broken object level authorization. Проверка роли тут не поможет, нужно сравнить владельца. Удобно включить условие прямо в запрос: искать обращение по номеру и `user_id`. Тогда чужая запись просто не найдётся.

Для чужой записи часто возвращают 404, а не 403. Ответ 403 подтвердил бы, что запись с таким номером существует.

### Права AI-агента

Агент действует от имени пользователя и не должен получать больше прав, чем у него. Инструкция «не показывай чужие заказы» в prompt не является защитой: модель можно уговорить. Проверка находится в коде инструмента и использует личность из токена, а не номер клиента, который предложила модель. Принцип минимальных прав называется least privilege.

### На собеседовании: доступ

**What is RBAC?**

> Role-based access control assigns permissions to roles and roles to users. An operator can read reports, a customer can create tickets. It is easy to audit. When access depends on ownership or context, I add object-level checks.

**When do you return 401, 403 and 404?**

> 401 when the user is not authenticated, 403 when the user is known but lacks permission, and 404 when the resource does not exist or I do not want to reveal it.

**A user changes the id in the URL and sees another customer's order. What is wrong?**

> Object-level authorization is missing. The endpoint checks that the user is logged in but not that the order belongs to them. I filter the query by the owner and add a test for it.

**How would you limit what an AI agent can do?**

> The agent uses the permissions of the current user, tools check access on the server, and dangerous actions require confirmation. I never rely on the prompt for security.

Последний вопрос всё чаще задают на позицию AI Engineer. Ответ, в котором права проверяет сервер, а не модель, считается обязательным минимумом.

### Как рассказать о безопасности проекта

> Users log in with a password that is stored as an Argon2 hash. The API returns a short-lived signed token. A dependency validates it and loads the user, so role changes apply immediately. Reports are available only to operators, and the check runs on the server. The AI agent uses the same service and the same permissions. The next step is checking ownership of individual tickets.

Последнее предложение честно называет пробел. Интервьюер почти наверняка спросит о чужих записях, и лучше поднять эту тему самому.

**What is the difference between RBAC and ABAC?**

> RBAC decides by role, ABAC decides by attributes of the user, the resource and the context. RBAC is simpler to understand and audit. I start with roles and add attribute checks, such as ownership or department, where roles are not enough.

**Can you hide a button instead of checking permissions?** Скрытая кнопка улучшает интерфейс, но не защищает. Запрос к API можно отправить вручную, поэтому каждое действие проверяет сервер.

## Практика

За 10 минут закрой API `support-assistant`: обращение создаёт вошедший пользователь, отчёт открывает только оператор.

1. За четыре минуты добавь модель `User` с уникальным `email`, `password_hash` и `role`, примени миграцию `0002`. В `create_users.py` создай клиента `anna@shop.test` с паролем `anna-pass` и ролью `customer` и оператора `oleg@shop.test` с паролем `oleg-pass` и ролью `operator`.
2. За шесть минут перенеси `/login`, `CurrentUser` и `require_role` из примеров в `auth.py`, заменив словарь запросом к базе. Ключ возьми из обязательной настройки `jwt_secret`, значение запиши в `.env`. Закрой `POST /tickets` и `GET /report`.

Если маршрут входа лежит в `auth.py`, объяви его на `router = APIRouter()` и подключи через `app.include_router(router)`. Проверка `check_auth.py`.

```python
from fastapi.testclient import TestClient

from main import app

with TestClient(app) as client:
    body = {"order_id": 43, "text": "Нужен трек"}
    print("no token", client.post("/tickets", json=body).status_code)
    for name in ["anna", "oleg"]:
        form = {"username": f"{name}@shop.test", "password": f"{name}-pass"}
        token = client.post("/login", data=form).json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print(name, client.get("/report", headers=headers).status_code)
```

```text
no token 401
anna 403
oleg 200
```

В старом `check.py` перед созданием обращений теперь нужен вход.

## Что нужно уметь после занятия

- Объяснить разницу между authentication и authorization.
- Сохранить пароль в виде хеша и проверить его.
- Выдать JWT со сроком действия и проверить подпись.
- Получить текущего пользователя через зависимость.
- Закрыть адрес по роли и выбрать между 401 и 403.
- Хранить ключ подписи вне кода и git.

## Контрольные вопросы

1. What is the difference between authentication and authorization?
2. How does a JWT-based authentication system work?
3. Why should passwords be hashed with a slow algorithm and a salt?
4. Is the data inside a JWT secret?
5. How would you log a user out when using JWT?
6. When would you return 401, 403 and 404?
7. Why is a prompt not enough to restrict an AI agent?
