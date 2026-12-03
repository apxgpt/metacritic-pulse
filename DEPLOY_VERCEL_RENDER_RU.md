# Metacritic Pulse: Vercel + Render

Этот патч добавляет конфигурацию развертывания, не меняя исходный код приложения.

## Что получится

- Vercel собирает Vite/React-интерфейс в `dist`.
- Запросы `/api/*` с домена Vercel проксируются на Render.
- Render запускает существующий Express-сервер из `server.ts`.
- Почасовой scheduler и crawl worker работают внутри постоянно запущенного Render web service.
- SQLite хранится на persistent disk Render в каталоге `data`.

## 1. Добавьте файлы в GitHub

Распакуйте архив в корень репозитория `apxgpt/metacritic-pulse` и добавьте два файла:

- `vercel.json`
- `render.yaml`

Файл `DEPLOY_VERCEL_RENDER_RU.md` — инструкция, его тоже можно оставить в репозитории.

Закоммитьте и отправьте изменения в ветку `main`.

## 2. Создайте backend на Render

1. Откройте https://dashboard.render.com/blueprints
2. Нажмите **New Blueprint Instance**.
3. Подключите GitHub и выберите `apxgpt/metacritic-pulse`.
4. Render прочитает `render.yaml`.
5. Подтвердите создание сервиса.

В Blueprint задано имя сервиса `metacritic-pulse-api`, поэтому ожидаемый адрес:
`https://metacritic-pulse-api.onrender.com`

Если Render назначит другой адрес, замените домен в `vercel.json` на фактический адрес сервиса, сохраните и отправьте коммит.

ВАЖНО: конфигурация использует план Render Starter, потому что SQLite требует постоянного диска. На бесплатном сервисе файловая система эфемерная: база может исчезать при перезапуске или новом деплое.

## 3. Проверьте backend до подключения Vercel

Откройте:

`https://metacritic-pulse-api.onrender.com/api/health`

Ожидается JSON примерно такого вида:

`{"ok":true,"timestamp":"..."}`

Затем откройте:

`https://metacritic-pulse-api.onrender.com/api/worker/status`

Должен вернуться JSON со статусом воркера. Первый сбор может начаться автоматически при старте сервера.

Если `/api/health` не открывается, сначала исправьте деплой Render: откройте сервис → **Logs** и проверьте ошибку запуска/сборки.

## 4. Настройте Vercel

1. Откройте проект Vercel.
2. Убедитесь, что Root Directory — корень репозитория.
3. Framework Preset — Vite (или Other; параметры ниже задаются в `vercel.json`).
4. Build Command — `npm run build`.
5. Output Directory — `dist`.
6. Сделайте Redeploy после добавления `vercel.json`.

В `vercel.json` уже настроено проксирование `/api/*` на Render и fallback для SPA.

## 5. Финальная проверка

Откройте на домене Vercel:

- `/api/health` — должен вернуть `ok: true`.
- `/api/games` — должен вернуть JSON с полями `games`, `total`, `platforms`.
- `/api/worker/status` — должен вернуть статус планировщика.
- Главную страницу — каталог должен загрузиться.

Проверьте также вкладку Monitor в интерфейсе. SSE-поток `/api/worker/stream` проходит через тот же внешний rewrite.

## Важные замечания

- Не создавайте отдельный Vercel Cron для воркера: текущий `server.ts` уже запускает почасовой scheduler при старте backend.
- Не запускайте несколько экземпляров backend одновременно: каждый экземпляр имеет собственное состояние воркера и SQLite-файл. Для текущей архитектуры оставьте один Render web service instance.
- База SQLite сохраняется только на подключенном persistent disk.
- Если у Render поменяется домен сервиса, обновите `destination` в `vercel.json`.
- Не добавляйте секреты или `.env` в GitHub. Для текущего примера `APP_URL` не требуется для запуска API.
