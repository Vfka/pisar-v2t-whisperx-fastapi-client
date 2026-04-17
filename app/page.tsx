'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { Mic, Upload, History, Settings, LogOut, Feather } from 'lucide-react';import { isAuthenticated, clearAuth } from '../lib/auth';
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
      <header className="flex items-center justify-between border-b border-border/50 pb-6">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 bg-secondary rounded-full flex items-center justify-center border border-border shadow-inner">
            <Feather className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold tracking-tight text-primary">Писарь</h1>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">Голос в текст</p>
          </div>
        </div>        <div className="flex items-center gap-4">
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

      <nav className="flex p-1.5 bg-secondary/50 backdrop-blur-sm border border-border/40 rounded-2xl max-w-md mx-auto shadow-sm">
        <button
          onClick={() => setActiveTab('upload')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl transition-all duration-300",
            activeTab === 'upload' ? "bg-background text-primary shadow-md scale-[1.02] border border-border/20" : "hover:text-primary/80 text-muted-foreground"
          )}
        >
          <Upload className="w-4 h-4" />
          <span className="font-medium">Загрузка</span>
        </button>
        <button
          onClick={() => setActiveTab('record')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl transition-all duration-300",
            activeTab === 'record' ? "bg-background text-primary shadow-md scale-[1.02] border border-border/20" : "hover:text-primary/80 text-muted-foreground"
          )}
        >
          <Mic className="w-4 h-4" />
          <span className="font-medium">Запись</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl transition-all duration-300",
            activeTab === 'history' ? "bg-background text-primary shadow-md scale-[1.02] border border-border/20" : "hover:text-primary/80 text-muted-foreground"
          )}
        >
          <History className="w-4 h-4" />
          <span className="font-medium">История</span>
        </button>
      </nav>

      <div className="min-h-[450px] border border-border/60 rounded-3xl p-8 bg-card/80 backdrop-blur-md shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full -mr-16 -mt-16 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/5 rounded-full -ml-16 -mb-16 blur-3xl" />
        <div className="relative z-10">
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
      </div>    </div>
  );
}
