# Praxis — тренажёр ВсОШ по английскому

React + TypeScript + Vite frontend with a small bundled Node + SQLite backend.
The backend serves the built SPA and the JSON API from one process, so a single
Node runtime and one persistent volume are all you need to host it.

## Что внутри

- **Варианты и разделы.** Мок целиком с таймером (`/paper/...`) и практика по
  одному разделу без таймера (`/practice/:paperId/:sectionId`).
- **Аккаунты.** Имя + пароль, scrypt-хеши, сессии в HttpOnly-cookie.
- **Синхронизация.** Позиция в варианте, таймер, закладки, счётчики прогресса,
  фокус-сессия и чек-лист хранятся на сервере за аккаунтом.
- **Ответы на задания** намеренно не сохраняются: они живут в открытой вкладке.

## Требования

- **Node.js ≥ 22.5** — используется встроенный модуль `node:sqlite`.
  Node 22 печатает `ExperimentalWarning` для SQLite, это ожидаемо.
- Сборка проверена на Node 22.23.

## Разработка

```bash
npm install
npm run dev:all        # Vite на :5173 + API на :8787
```

`npm run dev:all` поднимает оба процесса; Vite проксирует `/api` на
`127.0.0.1:8787`. Если удобнее — запускайте по отдельности:

```bash
npm run dev            # только фронтенд
npm run dev:api        # только API
```

## Продакшен

```bash
npm run build          # tsc -b && vite build → dist/
npm start              # API + статика из dist/
```

Один процесс отдаёт и `index.html`, и `/api/*`. Открывайте приложение по тому
адресу, на котором слушает сервер (по умолчанию `http://127.0.0.1:8787`).

### Переменные окружения

Скопируйте `.env.example` в `.env` и поправьте под сервер.

| Переменная       | По умолчанию      | Зачем                                                        |
| ---------------- | ----------------- | ------------------------------------------------------------ |
| `HOST`           | `127.0.0.1`       | Интерфейс. `0.0.0.0` — только если TLS терминирует контейнер. |
| `PORT`           | `8787`            | Порт API и статики.                                           |
| `DATA_DIR`       | `./server/data`   | Каталог с `praxis.sqlite`. Должен быть на постоянном томе.    |
| `NODE_ENV`       | —                 | `production` включает раздачу `dist/` и HSTS.                 |
| `SECURE_COOKIES` | `1` при проде     | Cookie только по HTTPS. Ставьте `0` только для локального HTTP. |
| `TRUST_PROXY`    | `0`               | `1`, если перед сервером стоит доверенный прокси с `X-Forwarded-For`. |

### TLS и прокси

Сервер сам TLS не терминирует — поставьте перед ним nginx или Caddy. Пример
для Caddy (сертификат выдаётся автоматически):

```caddy
praxis.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

При такой схеме оставьте `HOST=127.0.0.1`, включите `NODE_ENV=production` и
`TRUST_PROXY=1`. Cookie получат флаг `Secure`, HSTS будет отправляться.

### Данные и бэкапы

Всё состояние — один файл SQLite (WAL-режим) в `DATA_DIR`. Бэкап:

```bash
sqlite3 server/data/praxis.sqlite ".backup '/backup/praxis-$(date +%F).sqlite'"
```

Каталог `server/data/` и `*.sqlite*` в `.gitignore` — в репозиторий они не
попадают. Не теряйте этот том при пересоздании контейнера.

### Модель безопасности

- Пароли: scrypt, N=32768 / r=8 / p=1, 64-байтовый ключ, 16-байтовая соль;
  параметры хранятся в самой строке хеша, сравнение — `timingSafeEqual`.
- Сессии: случайный 32-байтовый токен, в базе лежит только его SHA-256.
  Cookie `HttpOnly`, `SameSite=Strict`, 14 дней скользящего простоя и
  30 дней жёсткого лимита.
- CSRF: проверка `Origin` + обязательный заголовок `X-Praxis-Request` +
  `Content-Type: application/json`.
- Перебор: троттлинг по IP и по имени (8 неудач за 15 минут) плюс грубый лимит
  на сами auth-эндпоинты. Ответы на вход всегда общие — по ним нельзя понять,
  существует ли имя.
- Заголовки: CSP, `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options`, HSTS в проде.

## Проверки

```bash
npx tsc -b             # типы
npm run lint           # eslint
npm run build          # прод-сборка
```

## Структура

```
server/          API: http, sessions, scrypt, throttle, SQLite
src/auth/        провайдер и guard'ы входа
src/lib/         api-клиент, синхронизация прогресса и фокуса
src/views/       страницы (Dashboard, Papers, PaperView, Focus, Settings, Login)
src/components/  карточки, навигатор, фокус-док
scripts/dev.mjs  запуск Vite и API одной командой
```
