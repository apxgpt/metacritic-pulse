# Metacritic Pulse

Сервис автоматического мониторинга игр с Metacritic, анализа отзывов критиков и игроков, разбора популярных летсплеев с YouTube и мониторинга работы воркеров в реальном времени. Работает полностью автономно без внешних LLM API и API-ключей.

## Скриншоты

Так выглядит сайт:

![Скриншот сайта 1](images/0.jpg)

![Скриншот сайта 2](images/1.jpg)

![Скриншот сайта 3](images/2.jpg)

![Скриншот сайта 4](images/3.jpg)

---

## Возможности

- **Почасовой сбор игр с Metacritic**:
  - Каждый час (и по кнопке принудительного запуска) выбирает до **20 игр**, которые ещё не обрабатывались в текущие сутки.
  - Первый проход за день берёт игры с главной страницы игр [`https://www.metacritic.com/game/`](https://www.metacritic.com/game/) (раздел **New Releases**).
  - Последующие проходы в рамках того же дня последовательно обходят страницы [`https://www.metacritic.com/browse/game/all/all/all-time/new/`](https://www.metacritic.com/browse/game/all/all/all-time/new/).
  - С наступлением новых суток выборка сбрасывается и начинается заново с `New Releases`.
  - Сохраняет новые игры и обновляет уже существующие записи (включая свежее резюме по отзывам) в SQLite (`data/metacritic.db`).
- **Карточка и каталог игр**:
  - Название, обложка, разработчик, издатель, жанры, дата релиза, описание, ссылка на видео с Metacritic.
  - Все платформы с индивидуальными оценками **Metascore** и **Userscore** (`PS5`, `NS2`, `PC`, `Xbox Series X`, `Switch` и др.).
  - Поиск по названию/студии, фильтр по платформам, сортировка по Metascore, Userscore, дате релиза, дате обновления и названию.
  - Подбор похожих игр из локальной базы (по жанрам, платформам, студии и текстовой близости описаний) с переходом по клику.
  - Полное локальное запоминание действий пользователя в `localStorage` (вкладка, фильтры, сортировка, поиск, открытая карточка игры, позиция прокрутки).
- **Анализ отзывов и YouTube-летсплеев**:
  - Раздельное резюме по отзывам критиков и по отзывам пользователей: что нравится, что не нравится и итоговая сводка.
  - Поиск самого популярного летсплея по игре на YouTube, извлечение текста субтитров/описания и формирование заключения со ссылкой на ролик.
- **Мониторинг воркеров в реальном времени (SSE)**:
  - Потоковое отображение статусов воркеров, прогресса текущего пакета, журнала событий и истории запусков.
  - Кнопка **«Принудительный запуск»** и сброс дневного прогресса.

---

## Требования к серверу

- **ОС**: Ubuntu 22.04 / 24.04 LTS или Debian 12+ (подойдёт любой Linux-сервер, macOS или Windows).
- **Node.js**: **v22.14+** (обязательно Node 22+, так как используется встроенный модуль `node:sqlite` и нативный запуск TypeScript `node server.ts`).
- **RAM**: от 512 MB (рекомендуется 1 GB+).
- **Диск**: от 1 GB свободного места (код, зависимости, SQLite-база `data/metacritic.db`).
- **Сеть**: исходящий HTTPS-доступ к `www.metacritic.com` и `www.youtube.com`.

---

## Структура проекта

```text
├── server.ts                  # Точка входа Express-сервера (API, SSE, статика/Vite)
├── server/
│   ├── db.ts                  # SQLite (node:sqlite), схема таблиц и операции с базой
│   ├── imageProxy.ts          # Серверный прокси изображений с кэшированием
│   ├── metacritic.ts          # Парсер Metacritic (__NUXT_DATA__, отзывы, платформы, видео)
│   ├── youtube.ts             # Поиск топ-летсплея на YouTube и извлечение субтитров
│   ├── analyzer.ts            # Локальный анализатор реальных отзывов и летсплеев
│   └── worker.ts              # Планировщик (1 раз/час), пул воркеров и SSE-шина
├── src/
│   ├── App.tsx                # Основное приложение (навигация, каталог, фильтры)
│   ├── types.ts               # Общие TypeScript-типы
│   ├── utils/
│   │   ├── gameLogic.ts       # Чистая бизнес-логика (похожие игры, фильтры, дневная очередь)
│   │   ├── userState.ts       # Локальное сохранение состояния пользователя (localStorage)
│   │   └── *.test.ts          # Модульные тесты (node:test)
│   └── components/            # UI-компоненты каталога, карточки игры и монитора воркеров
├── data/                      # Создаётся автоматически: SQLite-файл metacritic.db
├── .env.example               # Шаблон переменных окружения
└── package.json
```

---

## Быстрый старт (локально для разработки)

1. Клонируйте репозиторий и перейдите в директорию проекта:
   ```bash
   git clone <URL_РЕПОЗИТОРИЯ> metacritic-pulse
   cd metacritic-pulse
   ```

2. Установите зависимости:
   ```bash
   npm install
   ```

3. При необходимости создайте файл `.env` на основе `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Пример `.env`:
   ```env
   PORT=3000
   APP_URL="http://localhost:3000"
   ```

4. Запустите сервер в режиме разработки:
   ```bash
   npm run dev
   ```
   Приложение будет доступно по адресу `http://localhost:3000`.

5. Запустите тесты и проверку типов:
   ```bash
   npx tsx --test src/utils/gameLogic.test.ts src/utils/userState.test.ts server/analyzer.test.ts
   npm run lint
   ```

---

## Полная установка на production-сервер (Ubuntu / Debian)

### Шаг 1. Установка Node.js 22 LTS и системных утилит

Подключитесь к серверу по SSH и установите Node.js 22 через NodeSource:

```bash
sudo apt-get update
sudo apt-get install -y curl git build-essential nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v   # должно вывести v22.14.0 или выше
npm -v
```

### Шаг 2. Загрузка кода и установка зависимостей

Создайте директорию приложения (`/opt/metacritic-pulse`) и клонируйте проект:

```bash
sudo mkdir -p /opt/metacritic-pulse
sudo chown -R $USER:$USER /opt/metacritic-pulse
git clone <URL_РЕПОЗИТОРИЯ> /opt/metacritic-pulse
cd /opt/metacritic-pulse

npm install
```

### Шаг 3. Настройка переменных окружения

Создайте `.env` в корне `/opt/metacritic-pulse`:

```bash
cat << 'EOF' > /opt/metacritic-pulse/.env
NODE_ENV=production
PORT=3000
APP_URL="https://your-domain.example.com"
EOF

chmod 600 /opt/metacritic-pulse/.env
```

### Шаг 4. Сборка фронтенда

Соберите клиентскую часть (Vite соберёт бандл в `dist/`):

```bash
cd /opt/metacritic-pulse
npm run build
```

Проверьте пробный запуск production-сервера:

```bash
NODE_ENV=production npm start
```

Убедитесь, что в консоли появилось сообщение `Metacritic Pulse server running on http://0.0.0.0:3000`, а `curl http://localhost:3000/api/health` возвращает `{"ok":true,...}`. Остановите пробный запуск (`Ctrl+C`).

### Шаг 5. Настройка автозапуска через `systemd`

Создайте unit-файл службы:

```bash
sudo tee /etc/systemd/system/metacritic-pulse.service > /dev/null << 'EOF'
[Unit]
Description=Metacritic Pulse Game Analyzer
After=network.target

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/metacritic-pulse
EnvironmentFile=/opt/metacritic-pulse/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/node /opt/metacritic-pulse/server.ts
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF
```

Выдайте права пользователю `www-data` на директорию проекта (чтобы сервис мог писать в `data/metacritic.db`):

```bash
sudo mkdir -p /opt/metacritic-pulse/data
sudo chown -R www-data:www-data /opt/metacritic-pulse
```

Активируйте и запустите службу:

```bash
sudo systemctl daemon-reload
sudo systemctl enable metacritic-pulse
sudo systemctl start metacritic-pulse
sudo systemctl status metacritic-pulse
```

Просмотр логов в реальном времени:

```bash
sudo journalctl -u metacritic-pulse -f
```

### Шаг 6. Настройка Nginx Reverse Proxy и HTTPS (SSL)

Создайте конфигурацию Nginx `/etc/nginx/sites-available/metacritic-pulse`:

```nginx
server {
    listen 80;
    server_name your-domain.example.com;

    # Отдельный location для SSE-потока мониторинга воркеров (/api/worker/stream)
    location /api/worker/stream {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Критично для Server-Sent Events: отключаем буферизацию и увеличиваем таймаут
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding on;
        proxy_read_timeout 3600s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Включите сайт и перезапустите Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/metacritic-pulse /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Подключите бесплатный SSL-сертификат Let's Encrypt через Certbot:

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.example.com
```

---

## Обслуживание и обновление на сервере

### Обновление до новой версии

```bash
cd /opt/metacritic-pulse
sudo -u www-data git pull
sudo -u www-data npm install
sudo -u www-data npm run build
sudo systemctl restart metacritic-pulse
```

### Резервное копирование базы данных

Все собранные игры, история запусков и дневной прогресс хранятся в SQLite-файле `/opt/metacritic-pulse/data/metacritic.db`. Для безопасного бэкапа при работающем сервере:

```bash
sqlite3 /opt/metacritic-pulse/data/metacritic.db ".backup '/tmp/metacritic-backup.db'"
```

---

## Основные API-эндпоинты

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/health` | Проверка работоспособности сервера |
| `GET` | `/api/games` | Список игр (`search`, `platform`, `sortBy`) |
| `GET` | `/api/games/:slug` | Полная карточка игры + похожие игры |
| `POST` | `/api/games/:slug/refresh` | Принудительное обновление конкретной игры и её анализа |
| `GET` | `/api/worker/status` | Текущее состояние планировщика, воркеров и логов |
| `GET` | `/api/worker/stream` | SSE-поток событий воркеров в реальном времени |
| `POST` | `/api/worker/trigger` | Принудительный запуск обхода (`{"batchSize": 20}`) |
| `POST` | `/api/worker/reset-today` | Сброс дневного счётчика для повторного обхода с `New Releases` |
