# Развёртывание Aitdin 1.1.0

## Локальный запуск

```bash
node --version  # требуется 22.5+
npm start
```

Открой `http://127.0.0.1:4173`. Установка npm-пакетов не требуется.

Для локальной сети укажи `HOST=0.0.0.0`. Не выставляй HTTP-порт напрямую в публичный интернет.

## Переменные окружения

- `HOST` — адрес bind (по умолчанию `127.0.0.1`).
- `PORT` — порт (по умолчанию `4173`).
- `NODE_ENV=production` — включает secure cookies и не включает демо-режим по умолчанию.
- `AITDIN_DEMO_MODE=false` — явно отключает демонстрационные аккаунты.
- `AITDIN_DATA_DIR` — каталог постоянной SQLite-базы.

Файл `.env.example` только шаблон; без внешнего dotenv-пакета сервер сам `.env` не читает.

## Docker

Для простого запуска через Compose (отключает демо и сохраняет SQLite в named volume):

```bash
docker compose up -d --build
```

Compose публикует порт только на `127.0.0.1`; перед ним можно настроить Caddy.

Ручная сборка и запуск:

```bash
docker build -t aitdin:1.1.0 .
docker volume create aitdin-data
docker run -d \
  --name aitdin \
  --restart unless-stopped \
  -p 127.0.0.1:4173:4173 \
  -v aitdin-data:/app/data \
  -e NODE_ENV=production \
  -e AITDIN_DEMO_MODE=false \
  -e HOST=0.0.0.0 \
  aitdin:1.1.0
```

Контейнер слушает внутренний порт `4173`; volume хранит SQLite после пересоздания контейнера. Перед обновлением сделай backup.

## HTTPS через Caddy

Настрой DNS на сервер и измени `Caddyfile.example`:

```caddyfile
social.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:4173
}
```

Caddy автоматически управляет TLS сертификатами при корректной DNS/сетевой конфигурации. В `NODE_ENV=production` cookie имеет атрибут `Secure`, поэтому работа входа требует HTTPS.

## PWA / offline

Service worker кэширует shell и статические ресурсы. Запросы `/api`, сессии, сообщения и private content не кэшируются. Приложение можно установить в браузере; действия пользователя требуют доступного сервера.

## Проверка и производительность

```bash
npm test
npm run benchmark
```

Benchmark измеряет локальные HTTP endpoints на текущем хосте; это не производственный SLA и не прогноз интернета.

## Обязательные production-задачи

1. HTTPS, firewall, непривилегированный системный пользователь.
2. Постоянное хранилище SQLite, резервные копии и тест восстановления.
3. Мониторинг, ротация логов, обработка жалоб и модерация.
4. Security review, load testing, accessibility review.
5. Политика приватности, условия использования, процедура удаления данных.
6. Email recovery/MFA, административная панель и E2E message encryption — если требуются продуктом.

См. `../SECURITY.md` и `../PRIVACY.md`.
