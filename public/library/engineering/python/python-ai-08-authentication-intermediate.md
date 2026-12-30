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

## Распределение времени

| Минуты | Тема                     |
| ------ | ------------------------ |
| 00–05  | Active Recall            |
| 05–11  | Password hashing         |
| 11–19  | JWT                      |
| 19–28  | Current user             |
| 28–35  | Basic RBAC               |
| 35–55  | Самостоятельная практика |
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

## Практика

За 20 минут добавь вход и роли в `support-assistant`. Отправная точка: проект с миграциями из занятия 07. Клиент создаёт обращения, отчёт открывает только оператор.

1. За четыре минуты добавь модель `User`: `id`, уникальный `email`, `password_hash`, `role` со значением `customer` по умолчанию на стороне базы. Создай и примени миграцию `0003`.
2. За четыре минуты добавь настройки `jwt_secret` без значения по умолчанию и `token_minutes`. Создай ключ командой `uv run python -c "import secrets; print(secrets.token_urlsafe(32))"` и запиши его в `.env` как `SUPPORT_JWT_SECRET`. Подключи файл через `env_file` и проверь, что `.env` указан в `.gitignore`.
3. За две минуты напиши `create_users.py`. Он добавляет клиента `anna@shop.test` с паролем `anna-pass` и оператора `oleg@shop.test` с паролем `oleg-pass` и ролью `operator`. В базу попадают только хеши.
4. За семь минут создай `auth.py`: `POST /login`, `GET /me`, `CurrentUser` и `require_role`. Пользователя ищи через `AsyncSession`. Маршруты в отдельном файле объявляют на `router = APIRouter()` из `fastapi` и подключают в `main.py` вызовом `app.include_router(router)`.
5. За три минуты закрой `POST /tickets` для анонимных запросов, а `GET /report` для всех, кроме оператора. Запусти проверку.

```python
from fastapi.testclient import TestClient

from main import app

ANNA = {"username": "anna@shop.test", "password": "anna-pass"}
OLEG = {"username": "oleg@shop.test", "password": "oleg-pass"}

def login(client: TestClient, form: dict[str, str]) -> dict[str, str]:
    token = client.post("/login", data=form).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

with TestClient(app) as client:
    body = {"order_id": 43, "text": "Нужен трек"}
    print("no token", client.post("/tickets", json=body).status_code)
    wrong = {**ANNA, "password": "guess"}
    print("wrong password", client.post("/login", data=wrong).status_code)
    anna = login(client, ANNA)
    oleg = login(client, OLEG)
    print(client.get("/me", headers=anna).json())
    print("customer report", client.get("/report", headers=anna).status_code)
    print("operator report", client.get("/report", headers=oleg).status_code)
    broken = {"Authorization": anna["Authorization"] + "x"}
    print("broken token", client.get("/me", headers=broken).status_code)
```

Запись `{**ANNA, "password": "guess"}` копирует словарь и заменяет одно поле, как spread в TypeScript. Сохрани файл как `check_auth.py`. Ожидаемый вывод.

```text
no token 401
wrong password 401
{'email': 'anna@shop.test', 'role': 'customer'}
customer report 403
operator report 200
broken token 401
```

Старый `check.py` теперь получит 401 на создание обращений. Добавь в него вход Анны и передавай заголовок. Затем открой `/docs`, войди через Authorize и создай обращение оттуда.

Пока любой клиент может прочитать чужое обращение по номеру. Доступ к отдельным записям зависит от их владельца, к этому вернёмся на Advanced. Для рабочей системы текущего уровня недостаточно.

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
3. Why should passwords be hashed with a slow algorithm?
4. What is the purpose of a salt?
5. Is the data inside a JWT secret?
6. When would you return 401 and when 403?
7. Why is hiding a button not enough to protect an endpoint?
