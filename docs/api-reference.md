# API WhisperX (краткая справка)

Базовый URL для всех запросов: `/api` (проксируется через Nginx с Basic Auth).

## POST /speech-to-text

Отправка аудиофайла на распознавание.

### Query-параметры

| Параметр | Тип | По умолчанию | Описание |
|----------|-----|--------------|----------|
| `language` | string | `en` | Код языка (список см. в OpenAPI) |
| `task` | `transcribe` / `translate` | `transcribe` | |
| `model` | string | `tiny` | Модель Whisper |
| `chunk_size` | int | 20 | Размер чанка (сек) |
| `batch_size` | int | 8 | Размер батча |
| `min_speakers` | int | null | Для диаризации |
| `max_speakers` | int | null | Для диаризации |
| `device` | `cuda` / `cpu` | `cuda` | |
| `compute_type` | `float16` / `float32` / `int8` | `float16` | |
| `vad_onset` | float | 0.5 | |
| `vad_offset` | float | 0.363 | |

### Тело запроса

`multipart/form-data` с полем `file`.

### Ответ (200)

```json
{
  "identifier": "uuid",
  "message": "Task queued successfully"
}

GET /task/{identifier}
Статус и результат задачи.

Ответ (статус completed)
json
{
  "status": "completed",
  "result": {
    "segments": [
      {
        "start": 0.0,
        "end": 2.5,
        "text": "Пример текста",
        "words": [...]
      }
    ],
    "language": "ru"
  },
  "metadata": { ... },
  "error": null
}
Возможные статусы: queued, processing, completed, failed.

GET /task/all
Список всех задач.

Ответ
json
{
  "tasks": [
    {
      "identifier": "...",
      "status": "completed",
      "task_type": "transcription",
      "file_name": "audio.webm",
      "duration": 12.3,
      "start_time": "2025-03-15T10:30:00",
      "end_time": "2025-03-15T10:30:15"
    }
  ]
}
DELETE /task/{identifier}/delete
Удаление задачи (опционально).

Обработка 401 Unauthorized
Запросы защищены HTTP Basic Auth. Браузер автоматически предложит ввести логин/пароль при получении 401.