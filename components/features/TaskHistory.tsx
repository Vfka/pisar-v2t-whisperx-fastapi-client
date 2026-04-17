'use client';

import { useState, useEffect } from 'react';
import { 
  History, 
  RefreshCw, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Trash2, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2
} from 'lucide-react';
import { getTasks, updateTask, deleteTask, Task, addTask } from '../../lib/tasks';
import { getAuthHeader } from '../../lib/auth';
import { cn } from '../../lib/utils';
export default function TaskHistory() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTasks = async () => {
    // Сначала берем локальные
    const localTasks = getTasks();
    
    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const response = await fetch(`${baseUrl}/task/all`, {
        headers: { 'Authorization': getAuthHeader() || '' }
      });      
      if (response.ok) {
        const data = await response.json();
        // data.tasks содержит список задач с сервера
        if (data.tasks && Array.isArray(data.tasks)) {
          data.tasks.forEach((srvTask: any) => {
            // Синхронизируем серверные задачи с локальным хранилищем, если их там нет
            const exists = localTasks.find(t => t.id === srvTask.identifier);
            if (!exists) {
              addTask(srvTask.identifier, srvTask.file_name || 'Server Task');
            }
          });
        }
      }
    } catch (err) {
      console.error("Failed to fetch tasks from server:", err);
    }
    
    setTasks(getTasks());
  };

  useEffect(() => {
    loadTasks();
    // Авто-обновление каждые 30 секунд для незавершенных задач
    const interval = setInterval(refreshStatuses, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkStatus = async (taskId: string) => {
    try {
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const response = await fetch(`${baseUrl}/task/${taskId}`, {
        headers: { 'Authorization': getAuthHeader() || '' }
      });      
      if (!response.ok) return;
      
      const data = await response.json();
      
      if (data.status === 'completed') {
        // Формируем читаемый результат из сегментов
        let resultText = '';
        if (data.result && data.result.segments) {
          resultText = data.result.segments.map((s: any) => `[${s.start}-${s.end}] ${s.text}`).join('\n');
        } else {
          resultText = JSON.stringify(data.result, null, 2);
        }

        updateTask(taskId, { 
          status: 'completed', 
          result: resultText
        });
      } else if (data.status === 'failed') {
        updateTask(taskId, { status: 'error', error: data.error || 'Ошибка обработки' });
      } else if (data.status === 'processing' || data.status === 'queued') {
        updateTask(taskId, { status: 'processing' });
      }
      
      setTasks(getTasks());
    } catch (err) {
      console.error(`Error checking status for ${taskId}:`, err);
    }
  };
  const refreshStatuses = async () => {
    setIsRefreshing(true);
    const pendingTasks = tasks.filter(t => t.status === 'pending' || t.status === 'processing');
    await Promise.all(pendingTasks.map(t => checkStatus(t.id)));
    setIsRefreshing(false);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Удалить эту задачу из истории?')) {
      try {
        const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
        const response = await fetch(`${baseUrl}/task/${id}/delete`, {
          method: 'DELETE',
          headers: { 
            'Authorization': getAuthHeader() || '',
            'accept': 'application/json'
          }
        });        
        if (response.ok) {
          deleteTask(id);
          setTasks(getTasks());
        } else {
          console.error("Failed to delete task from server");
          // Все равно удаляем локально, если сервер вернул ошибку (например, задача уже удалена)
          deleteTask(id);
          setTasks(getTasks());
        }
      } catch (err) {
        console.error("Error deleting task:", err);
        // В случае сетевой ошибки тоже удаляем локально для отзывчивости интерфейса
        deleteTask(id);
        setTasks(getTasks());
      }
    }
  };  const downloadResult = (task: Task) => {
    if (!task.result) return;
    const blob = new Blob([task.result], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcription-${task.id}.txt`;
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
        {tasks.map((task) => (
          <div 
            key={task.id}
            className={cn(
              "border rounded-lg overflow-hidden transition-all bg-card",
              expandedId === task.id ? "ring-1 ring-primary/20 shadow-md" : "hover:border-primary/30"
            )}
          >
            <div 
              className="p-4 flex items-center gap-4 cursor-pointer"
              onClick={() => setExpandedId(expandedId === task.id ? null : task.id)}
            >
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                task.status === 'completed' ? "bg-green-500/10 text-green-500" :
                task.status === 'error' ? "bg-destructive/10 text-destructive" :
                "bg-blue-500/10 text-blue-500"
              )}>
                {task.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> :
                 task.status === 'error' ? <AlertCircle className="w-5 h-5" /> :
                 <Clock className={cn("w-5 h-5", task.status === 'processing' && "animate-pulse")} />}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{task.filename}</p>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase">
                    {task.id.slice(0, 8)}...
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(task.timestamp).toLocaleString('ru-RU')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={(e) => handleDelete(task.id, e)}
                  className="p-2 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                {expandedId === task.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </div>

            {expandedId === task.id && (
              <div className="px-4 pb-4 pt-0 border-t bg-muted/30">
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-muted-foreground">Результат</span>
                    {task.status === 'completed' && (
                      <button 
                        onClick={() => downloadResult(task)}
                        className="text-xs flex items-center gap-1 text-primary hover:underline"
                      >
                        <Download className="w-3 h-3" />
                        Скачать .txt
                      </button>
                    )}
                  </div>
                  
                  <div className="bg-background border rounded-md p-3 min-h-[100px] max-h-[300px] overflow-y-auto">
                    {task.status === 'completed' ? (
                      <pre className="text-xs whitespace-pre-wrap font-sans leading-relaxed">
                        {task.result}
                      </pre>
                    ) : task.status === 'error' ? (
                      <div className="flex flex-col items-center justify-center h-full text-destructive py-4">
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
        ))}
      </div>
    </div>
  );
}
