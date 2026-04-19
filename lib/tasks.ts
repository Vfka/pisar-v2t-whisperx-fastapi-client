export interface Task {
  id: string;
  filename: string;
  timestamp: number;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: string;
  resultSpeaker?: string;
  resultSrt?: string;
  error?: string;  processing_time?: number;
}

const STORAGE_KEY = 'whisper_tasks';

export const getTasks = (): Task[] => {
  if (typeof window === 'undefined') return [];
  const tasks = localStorage.getItem(STORAGE_KEY);
  return tasks ? JSON.parse(tasks) : [];
};

export const addTask = (id: string, filename: string) => {
  const tasks = getTasks();
  const newTask: Task = {
    id,
    filename,
    timestamp: Date.now(),
    status: 'pending'
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([newTask, ...tasks]));
};

export const updateTask = (id: string, updates: Partial<Task>) => {
  const tasks = getTasks();
  const updatedTasks = tasks.map(task => 
    task.id === id ? { ...task, ...updates } : task
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTasks));
};

export const deleteTask = (id: string) => {
  const tasks = getTasks();
  const filteredTasks = tasks.filter(task => task.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredTasks));
};
