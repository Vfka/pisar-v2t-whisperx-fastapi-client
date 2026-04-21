'use client';

import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Trash2, Send, Loader2, Settings } from 'lucide-react';
import { addTask } from '../../lib/tasks';
import { cn } from '../../lib/utils';

export default function Recorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [language, setLanguage] = useState('ru');
  const [model, setModel] = useState('large-v3');
  const [audioLevel, setAudioLevel] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Получение списка микрофонов
  useEffect(() => {
    const getDevices = async () => {
      try {
        // Сначала запрашиваем доступ, чтобы браузер открыл названия устройств
        await navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
          stream.getTracks().forEach(track => track.stop());
        }).catch(() => {});

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const audioDevices = allDevices.filter(device => device.kind === 'audioinput');
        setDevices(audioDevices);
        
        // Если текущий выбранный ID пустой или его нет в списке, выбираем первый доступный
        if (audioDevices.length > 0) {
          const exists = audioDevices.some(d => d.deviceId === selectedDeviceId);
          if (!selectedDeviceId || !exists) {
            setSelectedDeviceId(audioDevices[0].deviceId);
          }
        }
      } catch (err) {
        console.error("Error enumerating devices:", err);
      }
    };

    getDevices();
    navigator.mediaDevices.addEventListener('devicechange', getDevices);
    return () => navigator.mediaDevices.removeEventListener('devicechange', getDevices);
  }, [selectedDeviceId]);
  // Визуализация волны и уровня
  const startVisualization = (stream: MediaStream) => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    
    audioContextRef.current = audioContext;
    analyserRef.current = analyser;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = canvasRef.current;
    
    const updateLevel = () => {
      analyser.getByteFrequencyData(dataArray);
      
      // Расчет максимальной амплитуды для лучшей отзывчивости
      let max = 0;
      for (let i = 0; i < bufferLength; i++) {
        if (dataArray[i] > max) max = dataArray[i];
      }
      
      // Нормализуем: 0-255 -> 0-100
      const level = (max / 255) * 100;
      setAudioLevel(level);

      // Отрисовка на канвасе (старая визуализация)
      if (canvas) {        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const barWidth = (canvas.width / bufferLength) * 2.5;
          let barHeight;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            barHeight = dataArray[i] / 2;
            ctx.fillStyle = `rgb(239, 68, 68)`;
            ctx.fillRect(x, canvas.height / 2 - barHeight / 2, barWidth, barHeight);
            x += barWidth + 1;
          }
        }
      }
      
      animationRef.current = requestAnimationFrame(updateLevel);
    };
    
    updateLevel();
  };

  const startRecording = async () => {
    try {
      const constraints = { 
        audio: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true 
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/mpeg' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
        if (audioContextRef.current) audioContextRef.current.close();
      };
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      startVisualization(stream);
      
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Не удалось получить доступ к микрофону. Проверьте разрешения.");
    }
  };
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    }
  };

  const deleteRecording = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleUpload = async () => {
    if (!audioBlob) return;

    // Автоматическое скачивание файла сразу при нажатии
    const downloadUrl = URL.createObjectURL(audioBlob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `recording_${new Date().getTime()}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);

    setIsUploading(true);
    
    const formData = new FormData();    formData.append('file', audioBlob, 'recording.mp3');
    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const url = new URL(`${baseUrl}/speech-to-text`);
      url.searchParams.append('task', 'transcribe');
      url.searchParams.append('language', language);
      url.searchParams.append('model', model);
      url.searchParams.append('device', 'cuda');
      const response = await fetch(url.toString(), {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Ошибка при отправке');
      
      const data = await response.json();
      const taskId = data.identifier || data.task_id;
      
      // Сохраняем в серверную БД
      try {
        await fetch('/internal-api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: taskId, filename: 'Голосовая запись' })
        });
      } catch (dbErr) {        console.error('Failed to save task to DB:', dbErr);
      }

      addTask(taskId, 'Голосовая запись');
      alert(`Задача создана! ID: ${taskId}`);
      deleteRecording();
    } catch (err) {      console.error(err);
      alert('Ошибка при отправке на сервер');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6 py-8">
      {!audioUrl ? (
        <>
          {/* Выбор микрофона */}
          <div className="w-full max-w-xs space-y-2">
            <label className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-2">
              <Mic className="w-3 h-3" /> Источник записи
            </label>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              disabled={isRecording}
              className="w-full p-2 rounded-md border bg-background text-sm focus:ring-2 focus:ring-primary outline-none disabled:opacity-50"
            >
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Микрофон ${device.deviceId.slice(0, 5)}...`}
                </option>
              ))}
              {devices.length === 0 && <option>Микрофоны не найдены</option>}
            </select>
          </div>

          <div className="relative w-32 h-32 flex items-center justify-center">
            <div className={cn(
              "absolute inset-0 rounded-full bg-destructive/10 transition-transform duration-500",
              isRecording ? "scale-150 opacity-50 animate-ping" : "scale-100 opacity-0"
            )} />
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={cn(
                "relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-xl border-4 border-background",
                isRecording ? "bg-red-400/80 text-white" : "bg-primary text-primary-foreground hover:scale-105 hover:shadow-primary/20"
              )}
              style={isRecording ? { 
                transform: `scale(${1 + (audioLevel / 200)})`,
                transition: 'transform 0.1s ease-out'
              } : undefined}
            >
              {isRecording ? (
                <Square className="w-10 h-10" />
              ) : (
                <Mic className="w-10 h-10" />
              )}
            </button>          </div>

          <div className="text-center space-y-2 w-full max-w-xs">
            <p className="text-2xl font-mono font-bold">{formatTime(recordingTime)}</p>
            
            {isRecording && (
              <div className="space-y-1">
                <div className="h-4 w-full bg-muted rounded-full overflow-hidden flex gap-0.5 p-0.5">
                  {Array.from({ length: 20 }).map((_, i) => {
                    const step = (i + 1) * 5;
                    const isActive = audioLevel >= step;
                    let colorClass = "bg-muted-foreground/20";
                    
                    if (isActive) {
                      if (step <= 65) colorClass = "bg-green-500";
                      else if (step <= 85) colorClass = "bg-yellow-500";
                      else colorClass = "bg-red-500";
                    }
                    
                    return (
                      <div 
                        key={i} 
                        className={cn("flex-1 rounded-sm transition-colors duration-200", colorClass)}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="w-full max-w-md bg-card border rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Play className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Запись готова</h3>
                <p className="text-sm text-muted-foreground">{formatTime(recordingTime)}</p>
              </div>
            </div>
            <audio src={audioUrl} controls className="hidden" id="audio-player" />
            <button 
              onClick={() => {
                const audio = document.getElementById('audio-player') as HTMLAudioElement;
                audio?.play();
              }}
              className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
            >
              <Play className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium uppercase text-muted-foreground">Язык</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full p-2 rounded-lg border bg-background text-sm outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium uppercase text-muted-foreground">Модель</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full p-2 rounded-lg border bg-background text-sm outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="large-v3">Large V3 (Лучшая)</option>
                <option value="medium">Medium</option>
                <option value="base">Base (Быстрая)</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={deleteRecording}
              disabled={isUploading}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border border-border rounded-xl hover:bg-destructive/5 hover:text-destructive hover:border-destructive/20 transition-all disabled:opacity-50 font-medium"
            >
              <Trash2 className="w-4 h-4" />
              <span>Удалить</span>
            </button>
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-xl hover:opacity-90 hover:shadow-lg hover:shadow-primary/20 transition-all disabled:opacity-50 font-medium"
            >
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Отправить</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
