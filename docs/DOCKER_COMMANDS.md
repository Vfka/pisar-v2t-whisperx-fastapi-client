# Команды для работы с Docker (Windows/PowerShell)

Используйте эти команды, чтобы избежать ошибок синтаксиса `&&` и `&` в терминале Kodik/PowerShell.

## 1. Полная очистка и пересборка (Рекомендуется при ошибках)
Эта команда удаляет неиспользуемые контейнеры, сети и кэш сборки, а затем собирает проект с нуля без использования кэша.

```powershell
docker system prune -f; docker compose build --no-cache; docker compose up -d
```

## 2. Обычный запуск и обновление
Если вы внесли изменения в код и хотите их применить:

```powershell
docker compose up -d --build
```

## 3. Работа с логами
Посмотреть, что происходит внутри контейнера (ошибки Next.js, логи сервера):

```powershell
docker compose logs -f
```

## 4. Остановка и удаление контейнеров
```powershell
docker compose down
```

## 5. Исправление Dockerfile через PowerShell
Если нужно быстро перезаписать Dockerfile корректным содержимым (без ошибок разбиения строк):

```powershell
powershell -Command "Set-Content -Path Dockerfile -Value 'FROM node:20-alpine', 'WORKDIR /app', 'ENV NEXT_TELEMETRY_DISABLED 1', 'COPY package.json package-lock.json ./', 'RUN npm ci', 'COPY . .', 'RUN npm run build', 'ENV NODE_ENV production', 'EXPOSE 3001', 'ENV PORT 3001', 'CMD [\"npm\", \"start\"]'"
```

## 6. Проверка статуса
```powershell
docker compose ps
```
