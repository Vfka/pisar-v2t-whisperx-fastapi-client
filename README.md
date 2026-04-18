# Pisar (V2T) — WhisperX Web Client (FastAPI based)

Современный веб-интерфейс для мощной системы распознавания речи **WhisperX**, работающей через FastAPI. Проект позволяет преобразовывать аудио в текст с поддержкой диаризации, перевода и экспорта в субтитры.

## 🚀 О проекте

**Pisar** — это фронтенд на Next.js, специально разработанный для взаимодействия с [whisperX-fastapi](https://github.com/allseeteam/whisperx-fastapi). 

### Основные возможности:
- **Запись и загрузка:** Запись с микрофона (WebM) и загрузка файлов (MP3, WAV, OGG и др.).
- **Диаризация:** Разделение текста по ролям (спикерам).
- **Настройка моделей:** Выбор моделей (например, `large-v3`), языков и параметров нарезки (`chunk_size`).
- **История сессий:** Сохранение результатов в локальном хранилище браузера.
- **Экспорт:** Получение текста с разбивкой по паузам или в формате SRT.

## 🛠 Стек технологий
- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS.
- **Backend API:** WhisperX FastAPI (внешний сервис).
- **Deployment:** Docker & Docker Compose.

## 📦 Структура проекта
- `app/` — страницы и роутинг.
- `components/` — компоненты интерфейса (загрузчик, плеер, настройки).
- `docs/` — подробная документация по архитектуре и API.
- `Dockerfile` & `docker-compose.yml` — готовые конфиги для развертывания.

## ⚙️ Развертывание

### Запуск через Docker (рекомендуется)

1. Клонируйте репозиторий:
   ```bash
   git clone https://github.com/your-username/v2t-whisperx-client.git
   cd v2t-whisperx-client
   ```

2. Настройте переменные в `docker-compose.yml`:
   - `NEXT_PUBLIC_API_URL`: URL вашего WhisperX FastAPI (например, `https://your-api.ru/api`).

3. Запустите:
   ```bash
   docker-compose up -d --build
   ```
   Приложение будет доступно на порту `3001`.

### Локальная разработка
```bash
npm install
npm run dev
```

## 🔐 Авторизация и безопасность

Для защиты приложения и обеспечения персональной истории задач рекомендуется использовать **Authelia** в связке с **Nginx Proxy Manager (NPM)**.

### Рекомендуемая схема (Authelia)
Приложение настроено на получение идентификатора пользователя через заголовок `Remote-User`, который проставляет прокси-сервер после успешной авторизации.

#### Пример Docker Compose для Authelia:
```yaml
services:
  authelia:
    image: authelia/authelia
    container_name: authelia
    volumes:
      - ./authelia:/config
    networks:
      - proxy
    environment:
      - TZ=Europe/Moscow
    restart: unless-stopped
```

### ⚠️ Важное замечание по паролям
Стандартные пароли в конфигурационных файлах могут работать нестабильно. **Рекомендуется генерировать хеш пароля вручную** внутри контейнера Authelia:

1. Запустите команду генерации:
   ```bash
   docker exec -it authelia authelia hash-password "ваш_пароль"
   ```
2. Скопируйте полученный хеш в файл `users_database.yml`.

### Настройка Nginx Proxy Manager
Для того чтобы фронтенд отображал имя пользователя, добавьте в расширенную конфигурацию (Custom Locations) для `/` следующие строки:
```nginx
auth_request_set $user $upstream_http_remote_user;
add_header Remote-User $user;
add_header Access-Control-Expose-Headers "Remote-User";
proxy_set_header Remote-User $user;
```

Подробную инструкцию по интеграции читайте в [PISAR_AUTH_GUIDE.md](docs/PISAR_AUTH_GUIDE.md).

## 📖 Дополнительно
Подробности в папке `docs/`:
- [Архитектура](docs/architecture.md)
- [API Reference](docs/api-reference.md)
- [Функциональные требования](docs/functional-requirements.md)

---
Разработано для удобной работы с WhisperX. Свободно для использования и модификации.
