'use client';

import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Trash2, Send, Loader2, Settings } from 'lucide-react';
import { getAuthHeader } from '../../lib/auth';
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
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const audioDevices = allDevices.filter(device => device.kind === 'audioinput');
        setDevices(audioDevices);
        if (audioDevices.length > 0 && !selectedDeviceId) {
          setSelectedDeviceId(audioDevices[0].deviceId);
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
      if (!isRecording) {
        setAudioLevel(0);
        return;
      }
      
      analyser.getByteFrequencyData(dataArray);
      
      // Расчет среднего уровня для индикатора
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const average = sum / bufferLength;
      const level = Math.min(100, (average / 128) * 100);
      setAudioLevel(level);

      // Отрисовка на канвасе (старая визуализация)
      if (canvas) {
        const ctx = canvas.getContext('2d');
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
        const blob = new Blob(chunksRef.current, { type: 'audio/mp4' });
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
    setIsUploading(true);
    
    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.mp4');
    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const url = new URL(`${baseUrl}/speech-to-text`);
      url.searchParams.append('task', 'transcribe');
      url.searchParams.append('language', language);
      url.searchParams.append('model', model);
      url.searchParams.append('device', 'cuda');
      const response = await fetch(url.toString(), {        method: 'POST',        headers: {
          'Authorization': getAuthHeader() || '',
        },
        body: formData,
      });

      if (!response.ok) throw new Error('Ошибка при отправке');
      
      const data = await response.json();
      const taskId = data.identifier || data.task_id;
      addTask(taskId, 'Голосовая запись');
      alert(`Задача создана! ID: ${taskId}`);
      deleteRecording();    } catch (err) {
      console.error(err);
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
                isRecording ? "bg-destructive text-white animate-pulse" : "bg-primary text-primary-foreground hover:scale-105 hover:shadow-primary/20"
              )}
            >
              {isRecording ? <Square className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
            </button>          </div>
          
          <div className="text-center space-y-2 w-full max-w-xs">
            <p className="text-2xl font-mono font-bold">{formatTime(recordingTime)}</p>
            
            {/* Индикатор уровня сигнала */}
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
                        className={cn("flex-1 rounded-sm transition-colors duration-75", colorClass)}
                      />
                    );
                  })}
                </div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Уровень сигнала</p>
              </div>
            )}

            <p className="text-sm text-muted-foreground">
              {isRecording ? "Идет запись..." : "Нажмите, чтобы начать запись"}
            </p>
          </div>

          <canvas 
            ref={canvasRef} 
            width={300} 
            height={60} 
            className={cn("w-full max-w-xs h-16", !isRecording && "hidden")}
          />
        </>
      ) : (        <div className="w-full max-w-md space-y-6">
          <div className="p-4 border rounded-lg bg-muted/50 flex items-center gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Play className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">Запись готова</p>
              <p className="text-xs text-muted-foreground">{formatTime(recordingTime)}</p>
            </div>
            <audio src={audioUrl} controls className="hidden" id="audio-player" />
            <button 
              onClick={() => (document.getElementById('audio-player') as HTMLAudioElement)?.play()}
              className="p-2 hover:bg-accent rounded-full"
            >
              <Play className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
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
          </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Язык</label>
                <select 
                  value={language} 
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                >
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                  <option value="auto">Авто</option>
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
            </div>        </div>
      )}
    </div>
  );
}
