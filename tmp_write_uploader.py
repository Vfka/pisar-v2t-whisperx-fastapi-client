content = r"""'use client';

import { useState, useRef, useCallback } from 'react';
import {
  Upload, FileAudio, X, Send, Loader2,
  CheckCircle2, AlertCircle, ChevronDown, ChevronUp,
} from 'lucide-react';
import { getAuthHeader } from '../../lib/auth';
import { addTask } from '../../lib/tasks';
import { cn } from '../../lib/utils';

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

const ALLOWED_EXTENSIONS = [
  '.oga', '.m4a', '.aac', '.wav', '.amr', '.wma', '.awb',
  '.mp3', '.ogg', '.wmv', '.mkv', '.avi', '.mov', '.mp4',
  '.webm', '.flac',
];

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // Основные параметры
  const [language, setLanguage] = useState('ru');
  const [diarize, setDiarize] = useState(false);
  const [minSpeakers, setMinSpeakers] = useState(1);
  const [maxSpeakers, setMaxSpeakers] = useState(10);
  const [outputFormat, setOutputFormat] = useState<'plain' | 'srt'>('plain');

  // Расширенные параметры
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chunkSize, setChunkSize] = useState(20);
  const [batchSize, setBatchSize] = useState(8);

  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (f: File): string | null => {
    const ext = '.' + f.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `Формат не поддерживается. Допустимые: ${ALLOWED_EXTENSIONS.join(', ')}`;
    }
    if (f.size > MAX_FILE_SIZE) {
      return `Файл слишком большой. Максимум: ${formatBytes(MAX_FILE_SIZE)}`;
    }
    return null;
  };

  const handleFile = (f: File) => {
    const err = validateFile(f);
    if (err) {
      setErrorMsg(err);
      setStatus('error');
      setFile(null);
      return;
    }
    setFile(f);
    setStatus('idle');
    setErrorMsg('');
  };

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  }, []);

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => setIsDragging(false);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) handleFile(selected);
  };

  const clearFile = () => {
    setFile(null);
    setStatus('idle');
    setErrorMsg('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const url = new URL(`${baseUrl}/speech-to-text`);
      url.searchParams.append('task', 'transcribe');
      url.searchParams.append('language', language);
      url.searchParams.append('model', 'large-v3');
      url.searchParams.append('device', 'cuda');
      url.searchParams.append('output', outputFormat);
      url.searchParams.append('chunk_size', String(chunkSize));
      url.searchParams.append('batch_size', String(batchSize));
      if (diarize) {
        url.searchParams.append('diarize', 'true');
        url.searchParams.append('min_speakers', String(minSpeakers));
        url.searchParams.append('max_speakers', String(maxSpeakers));
      }

      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Authorization': getAuthHeader() || '',
        },
        body: formData,
      });

      if (response.status === 401) {
        throw new Error('Требуется авторизация. Введите логин и пароль в окне браузера.');
      }
      if (!response.ok) {
        throw new Error(`Ошибка сервера: ${response.status}`);
      }

      const data = await response.json();
      const taskId = data.identifier || data.task_id;
      addTask(taskId, file.name);
      setStatus('success');
    } catch (err: any) {
      setErrorMsg(err.message || 'Неизвестная ошибка');
      setStatus('error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Зона загрузки */}
      {!file ? (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-2xl p-12 cursor-pointer transition-all duration-200',
            isDragging
              ? 'border-primary bg-primary/5 scale-[1.01]'
              : 'border-border/60 hover:border-primary/50 hover:bg-accent/30'
          )}
        >
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Upload className="w-8 h-8 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-semibold text-foreground">Перетащите файл сюда</p>
            <p className="text-sm text-muted-foreground mt-1">или нажмите для выбора</p>
            <p className="text-xs text-muted-foreground/70 mt-2">
              MP3, WAV, OGG, M4A, AAC, FLAC, MP4, MKV и другие · до 500 MB
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED_EXTENSIONS.join(',')}
            onChange={onInputChange}
            className="hidden"
          />
        </div>
      ) : (
        /* Карточка выбранного файла */
        <div className="flex items-center gap-4 p-4 border border-border/60 rounded-2xl bg-secondary/30">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileAudio className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{file.name}</p>
            <p className="text-sm text-muted-foreground">{formatBytes(file.size)}</p>
          </div>
          <button
            onClick={clearFile}
            className="p-2 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-full transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Статус ошибки */}
      {status === 'error' && errorMsg && (
        <div className="flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 rounded-xl">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Статус успеха */}
      {status === 'success' && (
        <div className="flex items-center gap-2 text-green-600 text-sm p-3 bg-green-500/10 rounded-xl">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Задача создана! Следите за статусом во вкладке «История».</span>
        </div>
      )}

      {/* Параметры (показываем только если файл выбран) */}
      {file && status !== 'success' && (
        <div className="space-y-4">
          {/* Язык */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase text-muted-foreground">Язык</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-border/60 bg-background text-sm focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="ru">Русский</option>
              <option value="en">Английский</option>
              <option value="uk">Украинский</option>
              <option value="zh">Китайский</option>
            </select>
          </div>

          {/* Формат вывода */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase text-muted-foreground">Формат вывода</label>
            <div className="flex gap-3">
              {(['plain', 'srt'] as const).map((fmt) => (
                <label key={fmt} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="outputFormat"
                    value={fmt}
                    checked={outputFormat === fmt}
                    onChange={() => setOutputFormat(fmt)}
                    className="accent-primary"
                  />
                  <span className="text-sm">{fmt === 'plain' ? 'Текст' : 'SRT субтитры'}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Диаризация */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={diarize}
                onChange={(e) => setDiarize(e.target.checked)}
                className="accent-primary w-4 h-4"
              />
              <span className="text-sm font-medium">Диаризация (разделение по спикерам)</span>
            </label>
            {diarize && (
              <div className="flex gap-4 pl-6">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Мин. спикеров</label>
                  <input
                    type="number"
                    min={1} max={10}
                    value={minSpeakers}
                    onChange={(e) => setMinSpeakers(Number(e.target.value))}
                    className="w-20 p-2 rounded-lg border border-border/60 bg-background text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Макс. спикеров</label>
                  <input
                    type="number"
                    min={1} max={10}
                    value={maxSpeakers}
                    onChange={(e) => setMaxSpeakers(Number(e.target.value))}
                    className="w-20 p-2 rounded-lg border border-border/60 bg-background text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Расширенные параметры */}
          <div className="border border-border/40 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium hover:bg-accent/30 transition-colors"
            >
              <span>Расширенные параметры</span>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAdvanced && (
              <div className="px-4 pb-4 space-y-4 border-t border-border/40 pt-3">
                <p className="text-xs text-muted-foreground">
                  Размер чанка влияет на потребление памяти, размер батча — на скорость обработки.
                </p>
                <div className="flex gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Размер чанка (сек)</label>
                    <input
                      type="number"
                      min={10} max={30}
                      value={chunkSize}
                      onChange={(e) => setChunkSize(Number(e.target.value))}
                      className="w-24 p-2 rounded-lg border border-border/60 bg-background text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Размер батча</label>
                    <input
                      type="number"
                      min={1} max={16}
                      value={batchSize}
                      onChange={(e) => setBatchSize(Number(e.target.value))}
                      className="w-24 p-2 rounded-lg border border-border/60 bg-background text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Кнопка отправки */}
          <button
            onClick={handleUpload}
            disabled={status === 'uploading'}
            className={cn(
              'w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all',
              status === 'uploading'
                ? 'bg-primary/50 cursor-not-allowed text-primary-foreground'
                : 'bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20'
            )}
          >
            {status === 'uploading' ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Отправка...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Распознать
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
"""

with open(r'components/features/FileUploader.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
