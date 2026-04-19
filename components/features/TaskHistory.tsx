'use client';

import { useState, useEffect } from 'react';
import { 
  History, 
  RefreshCw, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Trash2, 
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  FileText,
<<<<<<< HEAD
  FileCode
} from 'lucide-react';
import { getTasks, updateTask, deleteTask, Task, addTask } from '../../lib/tasks';
=======
  FileCode,
  Copy,
  Check
} from 'lucide-react';import { getTasks, updateTask, deleteTask, Task, addTask } from '../../lib/tasks';
>>>>>>> 5d0c74c
import { cn } from '../../lib/utils';

export default function TaskHistory() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewFormat, setViewFormat] = useState<Record<string, 'plain' | 'speaker' | 'srt'>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleFormat = (taskId: string, format: 'plain' | 'speaker' | 'srt') => {    setViewFormat(prev => ({
      ...prev,
      [taskId]: format
    }));
  };

  const loadTasks = async () => {
    try {
      // 1. Сначала получаем список ID задач из нашей SQLite
      const dbResponse = await fetch('/internal-api/tasks');
      if (!dbResponse.ok) throw new Error('Failed to fetch tasks from DB');
      const { tasks: dbTasks } = await dbResponse.json();      
      if (!dbTasks || dbTasks.length === 0) {
        setTasks([]);
        return;
      }

      // 2. Для каждой задачи из БД запрашиваем актуальный статус с основного бэкенда
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      
      const updatedTasks = await Promise.all(dbTasks.map(async (dbTask: any) => {
        try {
          const response = await fetch(`${baseUrl}/task/${dbTask.id}`);
          if (response.ok) {
            const data = await response.json();
            
            // Парсинг текста: каждый сегмент с новой строки
            let resultText = '';
<<<<<<< HEAD
=======
            let resultSpeaker = '';
>>>>>>> 5d0c74c
            let resultSrt = '';
            
            if (data.result && data.result.segments) {
              const segments = data.result.segments;
              
<<<<<<< HEAD
              resultText = segments.map((s: any) => {
=======
              resultText = segments.map((s: any) => s.text.trim()).join('\n');
              
              resultSpeaker = segments.map((s: any) => {
>>>>>>> 5d0c74c
                const speaker = s.speaker ? `(${s.speaker}) ` : '';
                return `${speaker}${s.text.trim()}`;
              }).join('\n');

              // Генерируем SRT если его нет в ответе
              if (data.result_srt) {
                resultSrt = data.result_srt;
              } else {
                const formatTime = (seconds: number) => {
                  const date = new Date(0);
                  date.setSeconds(seconds);
                  const ms = Math.floor((seconds % 1) * 1000);
                  return date.toISOString().substr(11, 8).replace('.', ',') + ',' + ms.toString().padStart(3, '0');
                };
                resultSrt = segments.map((s: any, i: number) => {
                  const speaker = s.speaker ? `[${s.speaker}] ` : '';
                  return `${i + 1}\n${formatTime(s.start)} --> ${formatTime(s.end)}\n${speaker}${s.text.trim()}\n`;
                }).join('\n');
              }
            } else {
              resultText = typeof data.result === 'string' ? data.result : 
                           data.result_text || JSON.stringify(data.result || '', null, 2);
<<<<<<< HEAD
=======
              resultSpeaker = resultText;
>>>>>>> 5d0c74c
              resultSrt = data.result_srt || '';
            }

            const processingTime = data.duration || (data.metadata && data.metadata.duration);

            // Если задача завершена и в БД еще нет времени обработки, обновляем БД
            if (data.status === 'completed' && processingTime && !dbTask.processing_time) {
              fetch('/internal-api/tasks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  id: dbTask.id,
                  status: 'completed',
                  processing_time: processingTime
                })
              }).catch(err => console.error('Failed to update task in DB:', err));
            }

            return {
              id: dbTask.id,
              filename: dbTask.filename || 'Server Task',
              timestamp: dbTask.timestamp,
              status: data.status === 'failed' ? 'error' : 
                      (data.status === 'queued' || data.status === 'processing') ? 'processing' : 
                      data.status || 'pending',
              result: resultText,
<<<<<<< HEAD
=======
              resultSpeaker: resultSpeaker,
>>>>>>> 5d0c74c
              resultSrt: resultSrt,
              processing_time: processingTime || dbTask.processing_time
            };
          }
        } catch (e) {
          console.error(`Error fetching task ${dbTask.id}:`, e);
        }
        // Если не удалось получить данные с бэкенда, возвращаем данные из БД
        return {
          id: dbTask.id,
          filename: dbTask.filename,
          timestamp: dbTask.timestamp,
          status: dbTask.status || 'pending'
        };
      }));

      setTasks(updatedTasks as Task[]);
    } catch (err) {
      console.error("Failed to load tasks:", err);
    }
  };  useEffect(() => {
    loadTasks();
    const interval = setInterval(refreshStatuses, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkStatus = async (taskId: string) => {
    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const response = await fetch(`${baseUrl}/task/${taskId}`);      
      if (!response.ok) return;
      
      const data = await response.json();
      
      if (data.status === 'completed') {
        let resultText = '';
        let resultSpeaker = '';
        let resultSrt = '';
        const processingTime = data.duration || (data.metadata && data.metadata.duration);

        // Обновляем в нашей БД
        fetch('/internal-api/tasks', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: taskId,
            status: 'completed',
            processing_time: processingTime
          })
        }).catch(err => console.error('Failed to update task in DB:', err));
        
        if (data.result && data.result.segments) {
          const segments = data.result.segments;
          
          // Каждый сегмент с новой строки
<<<<<<< HEAD
          resultText = segments.map((s: any) => {
=======
          resultText = segments.map((s: any) => s.text.trim()).join('\n');
          
          resultSpeaker = segments.map((s: any) => {
>>>>>>> 5d0c74c
            const speaker = s.speaker ? `(${s.speaker}) ` : '';
            return `${speaker}${s.text.trim()}`;
          }).join('\n');

          resultSrt = segments.map((s: any, i: number) => {            const formatTime = (seconds: number) => {
              const date = new Date(0);
              date.setSeconds(seconds);
              const ms = Math.floor((seconds % 1) * 1000);
              return date.toISOString().substr(11, 8).replace('.', ',') + ',' + ms.toString().padStart(3, '0');
            };
            const speaker = s.speaker ? `[Speaker ${s.speaker}] ` : '';
            return `${i + 1}\n${formatTime(s.start)} --> ${formatTime(s.end)}\n${speaker}${s.text.trim()}\n`;
          }).join('\n');
        } else {
          resultText = typeof data.result === 'string' ? data.result : JSON.stringify(data.result, null, 2);
<<<<<<< HEAD
=======
          resultSpeaker = resultText;
>>>>>>> 5d0c74c
        }

        setTasks(prev => prev.map(t => t.id === taskId ? {
          ...t,
          status: 'completed',
          result: resultText,
          resultSpeaker: resultSpeaker,
          resultSrt: resultSrt
<<<<<<< HEAD
        } : t));
      } else if (data.status === 'failed') {
=======
        } : t));      } else if (data.status === 'failed') {
>>>>>>> 5d0c74c
        setTasks(prev => prev.map(t => t.id === taskId ? {
          ...t,
          status: 'error',
          error: data.error || 'Ошибка обработки'
        } : t));
      } else if (data.status === 'processing' || data.status === 'queued') {
        setTasks(prev => prev.map(t => t.id === taskId ? {
          ...t,
          status: 'processing'
        } : t));
      }
    } catch (err) {
      console.error(`Error checking status for ${taskId}:`, err);
    }
  };

  const refreshStatuses = async () => {
    setIsRefreshing(true);
    const pendingTasks = tasks.filter(t => t.status === 'pending' || t.status === 'processing');
    if (pendingTasks.length > 0) {
      await Promise.all(pendingTasks.map(t => checkStatus(t.id)));
    } else {
      await loadTasks();
    }
    setIsRefreshing(false);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Удалить эту задачу из истории?')) {
      try {
        // 1. Удаляем из основного бэкенда (Whisper)
        const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
        await fetch(`${baseUrl}/task/${id}/delete`, {
          method: 'DELETE',
          headers: { 'accept': 'application/json' }
        });

        // 2. Удаляем из нашей локальной SQLite
        await fetch(`/internal-api/tasks?id=${id}`, {
          method: 'DELETE'
        });

        // 3. Удаляем из локального хранилища (если используется) и обновляем стейт
        deleteTask(id);
        setTasks(prev => prev.filter(t => t.id !== id));
      } catch (err) {
        console.error('Error deleting task:', err);
        // В случае ошибки все равно убираем из списка для пользователя
        setTasks(prev => prev.filter(t => t.id !== id));
      }
    }
  };
<<<<<<< HEAD
=======
  const copyToClipboard = (task: Task) => {
    const format = viewFormat[task.id] || 'plain';
    const content = format === 'srt' ? task.resultSrt : (format === 'speaker' ? task.resultSpeaker : task.result);
    if (!content) return;

    navigator.clipboard.writeText(content).then(() => {
      setCopiedId(task.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

>>>>>>> 5d0c74c
  const downloadResult = (task: Task) => {
    const format = viewFormat[task.id] || 'plain';
    const content = format === 'srt' ? task.resultSrt : (format === 'speaker' ? task.resultSpeaker : task.result);
    if (!content) return;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcription-${task.id}.${format === 'srt' ? 'srt' : 'txt'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  if (tasks.length === 0) {
    return (
      <div className="text-center py-12">
        <History className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-20" />
        <h2 className="text-xl font-semibold mb-2">История пуста</h2>
        <p className="text-muted-foreground">Здесь будут отображаться ваши задачи на транскрипцию</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          Ваши задачи
          <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
            {tasks.length}
          </span>
        </h2>
        <button 
          onClick={refreshStatuses}
          disabled={isRefreshing}
          className="text-sm flex items-center gap-1 text-primary hover:underline disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3 h-3", isRefreshing && "animate-spin")} />
          Обновить статусы
        </button>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => {
          const format = viewFormat[task.id] || 'plain';
          return (
            <div 
              key={task.id}
              className={cn(
                "border border-border/40 rounded-2xl overflow-hidden transition-all bg-secondary/5 backdrop-blur-sm",
                expandedId === task.id ? "ring-1 ring-primary/20 shadow-lg bg-secondary/10" : "hover:border-primary/30 hover:bg-secondary/10"
              )}
            >
              <div 
                className="p-5 flex items-center gap-4 cursor-pointer"
                onClick={() => setExpandedId(expandedId === task.id ? null : task.id)}
              >
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-border/20",
                  task.status === 'completed' ? "bg-green-500/10 text-green-600" :
                  task.status === 'error' ? "bg-destructive/10 text-destructive" :
                  "bg-primary/10 text-primary"
                )}>
                  {task.status === 'completed' ? <CheckCircle2 className="w-6 h-6" /> :
                   task.status === 'error' ? <AlertCircle className="w-6 h-6" /> :
                   <Clock className={cn("w-6 h-6", task.status === 'processing' && "animate-pulse")} />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-primary truncate">{task.filename}</p>
                    <span className="text-[10px] text-muted-foreground font-mono uppercase bg-secondary/30 px-1.5 py-0.5 rounded">
                      {task.id.slice(0, 8)}
                    </span>
                    {task.processing_time && (
                      <span className="text-[10px] text-green-600 font-medium bg-green-500/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {task.processing_time.toFixed(1)}с
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground font-medium mt-0.5">
                    {new Date(task.timestamp).toLocaleString('ru-RU')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => handleDelete(task.id, e)}
                    className="p-2.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-xl transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="p-2 text-muted-foreground/40">
                    {expandedId === task.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>
              {expandedId === task.id && (
                <div className="px-4 pb-4 pt-0 border-t bg-muted/30">
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {task.status === 'completed' && (
                          <div className="flex bg-background border rounded-md p-0.5">
                            <button 
                              onClick={(e) => { e.stopPropagation(); if(format !== 'plain') toggleFormat(task.id, 'plain'); }}
                              className={cn(
                                "px-2 py-1 text-[10px] rounded-sm transition-colors flex items-center gap-1",
                                format === 'plain' ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                              )}
                            >
                              <FileText className="w-3 h-3" />
                              TXT
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); if(format !== 'speaker') toggleFormat(task.id, 'speaker'); }}
                              className={cn(
                                "px-2 py-1 text-[10px] rounded-sm transition-colors flex items-center gap-1",
                                format === 'speaker' ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                              )}
                            >
                              <FileText className="w-3 h-3" />
                              SPKR
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); if(format !== 'srt') toggleFormat(task.id, 'srt'); }}
                              className={cn(
                                "px-2 py-1 text-[10px] rounded-sm transition-colors flex items-center gap-1",
                                format === 'srt' ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                              )}
                            >
                              <FileCode className="w-3 h-3" />
                              SRT
                            </button>
                          </div>
                        )}
                      </div>
                      {task.status === 'completed' && (
                        <div className="flex flex-col items-end gap-2">
                          <button 
                            onClick={() => downloadResult(task)}
                            disabled={format === 'srt' && !task.resultSrt}
                            className="text-xs flex items-center gap-1 text-primary hover:underline disabled:opacity-50 disabled:no-underline"
                          >
                            <Download className="w-3 h-3" />
                            Скачать .{format === 'srt' ? 'srt' : 'txt'}
                          </button>
                          <button 
                            onClick={() => copyToClipboard(task)}
                            className="text-xs flex items-center gap-1 text-primary hover:underline"
                          >
                            {copiedId === task.id ? (
                              <>
                                <Check className="w-3 h-3" />
                                Скопировано
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                В буфер
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <div className="bg-background border rounded-md p-3 min-h-[100px] max-h-[300px] overflow-y-auto">                      {task.status === 'completed' ? (
                        <pre className="text-xs whitespace-pre-wrap font-sans leading-relaxed">
                          {format === 'srt' 
                            ? (task.resultSrt || "Данные SRT отсутствуют для этой задачи. Нажмите 'Обновить статусы', чтобы подтянуть их с сервера.") 
                            : (format === 'speaker' ? task.resultSpeaker : task.result)}
                        </pre>
                      ) : task.status === 'error' ? (                        <div className="flex flex-col items-center justify-center h-full text-destructive py-4">
                          <AlertCircle className="w-8 h-8 mb-2 opacity-50" />
                          <p className="text-sm font-medium">{task.error || 'Произошла ошибка при обработке'}</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-4">
                          <Loader2 className="w-8 h-8 mb-2 animate-spin opacity-50" />
                          <p className="text-sm">Обработка аудио... Пожалуйста, подождите.</p>
                          <p className="text-[10px] mt-1">Статус обновляется автоматически</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}