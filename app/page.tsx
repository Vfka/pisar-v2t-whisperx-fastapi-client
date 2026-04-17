'use client';

import { useState, useEffect } from 'react';
import { Mic, Upload, History, Settings, LogOut } from 'lucide-react';
import { isAuthenticated, clearAuth } from '../lib/auth';
import { cn } from '../lib/utils';
import LoginForm from '../components/features/LoginForm';
import Recorder from '../components/features/Recorder';
import FileUploader from '../components/features/FileUploader';
import TaskHistory from '../components/features/TaskHistory';
export default function Home() {
  const [isAuth, setIsAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'record' | 'history'>('upload');

  useEffect(() => {
    setIsAuth(isAuthenticated());
  }, []);

  const handleLogout = () => {
    clearAuth();
    window.location.reload();
  };

  if (!isAuth) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <LoginForm />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold">V2T Client</h1>
          <p className="text-sm text-muted-foreground">WhisperX Transcription Service</p>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-accent rounded-full transition-colors" title="Настройки">
            <Settings className="w-5 h-5" />
          </button>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-destructive/10 text-destructive rounded-full transition-colors" 
            title="Выйти"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <nav className="flex p-1 bg-muted rounded-lg max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('upload')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-all",
            activeTab === 'upload' ? "bg-background shadow-sm" : "hover:text-foreground/80"
          )}
        >
          <Upload className="w-4 h-4" />
          <span>Загрузка</span>
        </button>
        <button
          onClick={() => setActiveTab('record')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-all",
            activeTab === 'record' ? "bg-background shadow-sm" : "hover:text-foreground/80"
          )}
        >
          <Mic className="w-4 h-4" />
          <span>Запись</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-all",
            activeTab === 'history' ? "bg-background shadow-sm" : "hover:text-foreground/80"
          )}
        >
          <History className="w-4 h-4" />
          <span>История</span>
        </button>
      </nav>

      <div className="min-h-[400px] border rounded-xl p-6 bg-card shadow-sm">
        {activeTab === 'upload' && (
          <FileUploader />
        )}
        
        {activeTab === 'record' && (
          <Recorder />
        )}

        {activeTab === 'history' && (
          <TaskHistory />
        )}
      </div>
    </div>
  );
}
