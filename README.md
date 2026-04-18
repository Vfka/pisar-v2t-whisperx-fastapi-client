# Pisar (V2T) — WhisperX Web Client (FastAPI based)

Современный веб-интерфейс для мощной системы распознавания речи **WhisperX**, работающей через FastAPI. Проект позволяет преобразовывать аудио в текст с поддержкой диаризации, перевода и экспорта в субтитры.

## 🚀 О проекте

**Pisar** — это фронтенд на Next.js, специально разработанный для взаимодействия с [whisperX-FastAPI](https://github.com/pavelzbornik/whisperX-FastAPI). 

### Основные возможности:
- **Запись и загрузка:** Запись с микрофона и загрузка файлов (MP3, WAV, OGG и др.).
- **Автоматическое сохранение:** При записи через рекордер файл автоматически скачивается на устройство пользователя.
- **Диаризация:** Разделение текста по ролям (спикерам).
- **Настройка моделей:** Выбор моделей (например, `large-v3`), языков и параметров нарезки.
- **История задач (SQLite):** Все задачи сохраняются в базе данных SQLite с привязкой к конкретному пользователю (через `Remote-User`).
- **Экспорт:** Получение текста с разбивкой по паузам или в формате SRT.

## 🛠 Стек технологий
- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS.
- **Backend API:** WhisperX FastAPI (внешний сервис).
- **Database:** SQLite (хранение метаданных задач и истории).
- **Deployment:** Docker & Docker Compose.

## 💾 Хранение данных
Проект использует SQLite для хранения истории транскрибаций. База данных (`database.sqlite`) монтируется через Docker Volume, что обеспечивает сохранность данных при перезапуске контейнеров. Каждая запись привязана к `user_id`, полученному из системы авторизации.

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

### Настройка Nginx Proxy Manager (NPM)

Для корректной работы авторизации и отображения имени пользователя, выполните следующие шаги в панели NPM:

1.  Откройте настройки вашего **Proxy Host**.
2.  Перейдите на вкладку **Custom locations**.
3.  Добавьте локацию `/` и вставьте в поле **Advanced Config** следующий код:

```nginx
auth_request /authelia;

# Редирект на страницу логина, если пользователь не авторизован
error_page 401 =302 https://auth.lytar.ru/?rd=$scheme://$http_host$request_uri;

# Получаем имя пользователя из Authelia
auth_request_set $user $upstream_http_remote_user;

# Пробрасываем имя пользователя на бэкенд
proxy_set_header Remote-User $user;

# Передаем имя пользователя фронтенду (для отображения в шапке)
add_header Remote-User $user;
add_header Access-Control-Expose-Headers "Remote-User";

# Стандартные настройки проксирования
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

4.  Добавьте локацию `/authelia` (внутренняя проверка):
    *   **Define Location:** `/authelia`
    *   **Scheme:** `http`
    *   **Forward IP:** IP вашего сервера с Authelia
    *   **Forward Port:** `9091`
    *   В **Advanced Config** для этой локации:
```nginx
internal;
proxy_pass http://192.168.2.128:9091/api/verify; # Укажите ваш IP
proxy_set_header Host $host;
proxy_set_header Content-Length "";
proxy_pass_request_body off;
```

Подробную инструкцию по интеграции читайте в [PISAR_AUTH_GUIDE.md](docs/PISAR_AUTH_GUIDE.md).


## 📖 Дополнительно
Подробности в папке `docs/`:
- [Архитектура](docs/architecture.md)
- [API Reference](docs/api-reference.md)
- [Функциональные требования](docs/functional-requirements.md)

---
Разработано для удобной работы с WhisperX. Свободно для использования и модификации.
