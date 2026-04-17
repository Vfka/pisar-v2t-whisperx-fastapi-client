content = """\
'use client';

import { useState, useRef } from 'react';
import {
  Upload, FileAudio, X, Send, Loader2,
  CheckCircle2, AlertCircle, ChevronDown, ChevronUp,
} from 'lucide-react';
import { getAuthHeader } from '../../lib/auth';
import { addTask } from '../../lib/tasks';

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

const ALLOWED_EXTENSIONS = [
  '.oga', '.m4a', '.aac', '.wav', '.amr', '.wma', '.awb',
  '.mp3', '.ogg', '.wmv', '.mkv', '.avi', '.mov', '.mp4',
];

const MAX_FILE_SIZE = 500 * 1024 * 1024;

export default function FileUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [taskId, setTaskId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [language, setLanguage] = useState('ru');
  const [model, setModel] = useState('large-v3');
  const [task, setTask] = useState('transcribe');
  const [diarization, setDiarization] = useState(false);
  const [minSpeakers, setMinSpeakers] = useState(1);
  const [maxSpeakers, setMaxSpeakers] = useState(10);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chunkSize, setChunkSize] = useState(20);
  const [batchSize, setBatchSize] = useState(8);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndSetFile = (f: File) => {
    if (f.size > MAX_FILE_SIZE) {
      alert('Файл слишком большой. Максимальный размер — 500 МБ.');
      return;
    }
    const name = f.name.toLowerCase();
    const allowed =
      ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext)) ||
      f.type.startsWith('audio/') ||
      f.type.startsWith('video/');
    if (!allowed) {
      alert('Пожалуйста, выберите поддерживаемый аудио или видео файл.');
      return;
    }
    setFile(f);
    setStatus('idle');
    setErrorMessage(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) validateAndSetFile(e.target.files[0]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) validateAndSetFile(e.dataTransfer.files[0]);
  };

  const removeFile = () => {
    setFile(null);
    setStatus('idle');
    setTaskId(null);
    setErrorMessage(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\\/$/, '');
      const url = new URL(`${baseUrl}/speech-to-text`);
      url.searchParams.append('task', task);
      url.searchParams.append('language', language);
      url.searchParams.append('model', model);
      url.searchParams.append('device', 'cuda');
      if (diarization) {
        url.searchParams.append('min_speakers', minSpeakers.toString());
        url.searchParams.append('max_speakers', maxSpeakers.toString());
      }
      url.searchParams.append('chunk_size', chunkSize.toString());
      url.searchParams.append('batch_size', batchSize.toString());

      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: { Authorization: getAuthHeader() || '' },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Ошибка при загрузке файла');
      }

      const data = await response.json();
      const id = data.identifier || data.task_id;
      addTask(id, file.name);
      setTaskId(id);
      setStatus('success');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Не удалось отправить файл на сервер';
      console.error(err);
      setErrorMessage(message);
      setStatus('error');
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed rounded-2xl p-16 flex flex-col items-center justify-center cursor-pointer hover:bg-secondary/30 hover:border-primary/40 transition-all duration-300 border-border/40 bg-secondary/10 group"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept={`audio/*,video/*,${ALLOWED_EXTENSIONS.join(',')}`}
            className="hidden"
          />
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-inner">
            <Upload className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-xl font-serif font-semibold text-primary">Выберите или перетащите файл</h3>
          <p className="text-sm text-muted-foreground mt-2 text-center max-w-xs">
            Аудио и видео форматы до 500 МБ. Мы превратим их в текст.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4 p-5 border border-border/60 rounded-2xl bg-secondary/20 shadow-sm">
            <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/10">
              <FileAudio className="w-7 h-7 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-primary truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground font-medium">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
            <button
              onClick={removeFile}
              disabled={status === 'uploading'}
              className="p-2.5 hover:bg-destructive/10 text-destructive rounded-xl transition-all disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {status !== 'success' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Язык</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  >
                    <option value="ru">Русский</option>
                    <option value="en">English</option>
                    <option value="uk">Украинский</option>
                    <option value="zh">Китайский</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Модель</label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  >
                    <option value="tiny">Быстрая (Tiny)</option>
                    <option value="base">Базовая (Base)</option>
                    <option value="large-v3">Точная (Large)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Задача</label>
                  <select
                    value={task}
                    onChange={(e) => setTask(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  >
                    <option value="transcribe">Транскрипция</option>
                    <option value="translate">Перевод на EN</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4 p-4 border border-border/40 rounded-2xl bg-secondary/10 shadow-inner">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={diarization}
                    onChange={(e) => setDiarization(e.target.checked)}
                    className="w-5 h-5 rounded-lg border-border text-primary focus:ring-primary/20 transition-all cursor-pointer"
                  />
                  <span className="text-sm font-bold text-primary/80 group-hover:text-primary transition-colors">
                    Диаризация (разделение по ролям)
                  </span>
                </label>
                {diarization && (
                  <div className="grid grid-cols-2 gap-4 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Мин. спикеров</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={minSpeakers}
                        onChange={(e) => setMinSpeakers(parseInt(e.target.value))}
                        className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Макс. спикеров</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={maxSpeakers}
                        onChange={(e) => setMaxSpeakers(parseInt(e.target.value))}
                        className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="border border-border/40 rounded-xl overflow-hidden">
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="w-full flex items-center justify-between p-3 bg-secondary/20 hover:bg-secondary/30 transition-colors text-sm font-bold text-primary/70"
                >
                  <span>Расширенные параметры</span>
                  {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showAdvanced && (
                  <div className="p-4 space-y-4 bg-background border-t border-border/40 animate-in fade-in slide-in-from-top-1">
                    <p className="text-[11px] text-muted-foreground italic">
                      Эти параметры влияют на скорость обработки и потребление ресурсов.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground">Размер чанка (сек)</label>
                        <input
                          type="number"
                          min="10"
                          max="30"
                          value={chunkSize}
                          onChange={(e) => setChunkSize(parseInt(e.target.value))}
                          className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground">Размер батча</label>
                        <input
                          type="number"
                          min="1"
                          max="16"
                          value={batchSize}
                          onChange={(e) => setBatchSize(parseInt(e.target.value))}
                          className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleUpload}
                disabled={status === 'uploading'}
                className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold text-lg hover:opacity-95 hover:shadow-xl hover:shadow-primary/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {status === 'uploading' ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Начать обработку</span>
                  </>
                )}
              </button>
            </div>
          )}

          {status === 'success' && (
            <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-start gap-4 animate-in zoom-in-95 duration-300">
              <CheckCircle2 className="w-6 h-6 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-base font-bold text-green-800">Файл успешно отправлен!</p>
                <p className="text-sm text-green-700/80 mt-1">
                  ID задачи: <span className="font-mono font-bold bg-green-500/10 px-1.5 py-0.5 rounded">{taskId}</span>
                </p>
                <button
                  onClick={removeFile}
                  className="text-sm font-bold text-green-700 underline mt-3 hover:text-green-800 transition-colors"
                >
                  Загрузить ещё один
                </button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-start gap-4">
              <AlertCircle className="w-6 h-6 text-destructive mt-0.5" />
              <div className="flex-1">
                <p className="text-base font-bold text-destructive">Ошибка загрузки</p>
                <p className="text-sm text-destructive/80 mt-1">{errorMessage}</p>
                <button
                  onClick={handleUpload}
                  className="text-sm font-bold text-destructive underline mt-3 hover:text-destructive/80 transition-colors"
                >
                  Попробовать снова
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
"""

with open('components/features/FileUploader.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print('DONE')
