'use client';

import { useState, useRef } from 'react';
import { Upload, FileAudio, X, Send, Loader2, CheckCircle2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { getAuthHeader } from '../../lib/auth';
import { addTask } from '../../lib/tasks';
import { cn } from '../../lib/utils';

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export default function FileUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [taskId, setTaskId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Основные параметры
  const [language, setLanguage] = useState('ru');
  const [model, setModel] = useState('large-v3');
  const [diarization, setDiarization] = useState(false);  const [minSpeakers, setMinSpeakers] = useState(1);
  const [maxSpeakers, setMaxSpeakers] = useState(10);
  const [outputFormat, setOutputFormat] = useState<'plain' | 'srt'>('plain');
  
  // Расширенные параметры
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chunkSize, setChunkSize] = useState(20);
  const [batchSize, setBatchSize] = useState(8);
  
  const [task, setTask] = useState('transcribe');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setStatus('idle');
      setErrorMessage(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type.startsWith('audio/') || droppedFile.name.endsWith('.mp3') || droppedFile.name.endsWith('.wav') || droppedFile.name.endsWith('.m4a')) {
        setFile(droppedFile);
        setStatus('idle');
        setErrorMessage(null);
      } else {
        alert('Пожалуйста, выберите аудио файл (MP3, WAV, M4A)');
      }
    }
  };

  const removeFile = () => {
    setFile(null);
    setStatus('idle');
    setTaskId(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setStatus('uploading');
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const url = new URL(`${baseUrl}/speech-to-text`);
      
      url.searchParams.append('task', task);
      url.searchParams.append('language', language);
      url.searchParams.append('model', model);
      url.searchParams.append('device', 'cuda');      
      // Добавляем параметры диаризации, если они заданы
      if (diarization) {
        url.searchParams.append('min_speakers', minSpeakers.toString());
        url.searchParams.append('max_speakers', maxSpeakers.toString());
      }
      
      url.searchParams.append('chunk_size', chunkSize.toString());
      url.searchParams.append('batch_size', batchSize.toString());

      const response = await fetch(url.toString(), {        method: 'POST',        headers: {
          'Authorization': getAuthHeader() || '',
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Ошибка при загрузке файла');
      }
      
      const data = await response.json();
      const taskId = data.identifier || data.task_id;
      addTask(taskId, file.name);
      setTaskId(taskId);
      setStatus('success');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Не удалось отправить файл на сервер');
      setStatus('error');
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          onDragOver={(e) => e.preventDefault()}          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center cursor-pointer hover:bg-accent/50 transition-colors border-muted-foreground/25"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="audio/*,.mp3,.wav,.m4a"
            className="hidden"
          />
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Upload className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-lg font-semibold">Выберите или перетащите файл</h3>
          <p className="text-sm text-muted-foreground mt-1">
            MP3, WAV, M4A до 25МБ
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4 p-4 border rounded-lg bg-card">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
              <FileAudio className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
            <button
              onClick={removeFile}
              disabled={status === 'uploading'}
              className="p-2 hover:bg-destructive/10 text-destructive rounded-full transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {status !== 'success' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase text-muted-foreground">Язык</label>
                  <select 
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full p-2 rounded-md border bg-background text-sm"
                  >
                    <option value="ru">Русский</option>
                    <option value="en">Английский</option>
                    <option value="uk">Украинский</option>
                    <option value="zh">Китайский</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase text-muted-foreground">Модель</label>
                  <select 
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full p-2 rounded-md border bg-background text-sm"
                  >
                    <option value="tiny">tiny</option>
                    <option value="base">base</option>
                    <option value="small">small</option>
                    <option value="medium">medium</option>
                    <option value="large">large</option>
                    <option value="large-v1">large-v1</option>
                    <option value="large-v2">large-v2</option>
                    <option value="large-v3">large-v3</option>
                    <option value="large-v3-turbo">large-v3-turbo</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase text-muted-foreground">Задача</label>
                  <select 
                    value={task}
                    onChange={(e) => setTask(e.target.value)}
                    className="w-full p-2 rounded-md border bg-background text-sm"
                  >
                    <option value="transcribe">Транскрипция</option>
                    <option value="translate">Перевод на EN</option>
                  </select>
                </div>
              </div>
              <div className="space-y-3 p-3 border rounded-lg bg-accent/20">                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={diarization} 
                    onChange={(e) => setDiarization(e.target.checked)}
                    className="w-4 h-4 rounded border-primary text-primary"
                  />
                  <span className="text-sm font-medium">Диаризация (разделение по ролям)</span>
                </label>

                {diarization && (
                  <div className="grid grid-cols-2 gap-4 pt-2 animate-in fade-in slide-in-from-top-1">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium uppercase text-muted-foreground">Мин. спикеров</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="10" 
                        value={minSpeakers}
                        onChange={(e) => setMinSpeakers(parseInt(e.target.value))}
                        className="w-full p-2 rounded-md border bg-background text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium uppercase text-muted-foreground">Макс. спикеров</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="10" 
                        value={maxSpeakers}
                        onChange={(e) => setMaxSpeakers(parseInt(e.target.value))}
                        className="w-full p-2 rounded-md border bg-background text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="border rounded-lg overflow-hidden">
                <button 
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="w-full flex items-center justify-between p-3 bg-accent/10 hover:bg-accent/20 transition-colors text-sm font-medium"
                >
                  <span>Расширенные параметры</span>
                  {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                
                {showAdvanced && (
                  <div className="p-4 space-y-4 bg-background border-t animate-in fade-in slide-in-from-top-1">
                    <p className="text-[11px] text-muted-foreground italic">
                      Эти параметры влияют на скорость обработки и потребление ресурсов.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium uppercase text-muted-foreground">Размер чанка (сек)</label>
                        <input 
                          type="number" 
                          min="10" 
                          max="30" 
                          value={chunkSize}
                          onChange={(e) => setChunkSize(parseInt(e.target.value))}
                          className="w-full p-2 rounded-md border bg-background text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium uppercase text-muted-foreground">Размер батча</label>
                        <input 
                          type="number" 
                          min="1" 
                          max="16" 
                          value={batchSize}
                          onChange={(e) => setBatchSize(parseInt(e.target.value))}
                          className="w-full p-2 rounded-md border bg-background text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {status === 'idle' && (
            <button
              onClick={handleUpload}
              className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Начать обработку
            </button>
          )}

          {status === 'uploading' && (
            <div className="flex flex-col items-center py-4 space-y-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm font-medium">Загрузка и создание задачи...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-green-700 dark:text-green-400">Файл успешно отправлен!</p>
                <p className="text-xs text-green-600/80 dark:text-green-400/80 mt-1">
                  ID задачи: <span className="font-mono font-bold">{taskId}</span>
                </p>
                <button 
                  onClick={removeFile}
                  className="text-xs font-semibold text-green-700 dark:text-green-400 underline mt-2"
                >
                  Загрузить еще один
                </button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive mt-0.5" />
              <div>
                <p className="text-sm font-medium text-destructive">Ошибка загрузки</p>
                <p className="text-xs text-destructive/80 mt-1">{errorMessage}</p>
                <button 
                  onClick={handleUpload}
                  className="text-xs font-semibold text-destructive underline mt-2"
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
