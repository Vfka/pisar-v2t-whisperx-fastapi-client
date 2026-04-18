'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { Mic, Upload, History, Settings, LogOut, Feather, User } from 'lucide-react';
import { cn } from '../lib/utils';
import Recorder from '../components/features/Recorder';
import FileUploader from '../components/features/FileUploader';
import TaskHistory from '../components/features/TaskHistory';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'upload' | 'record' | 'history'>('upload');
  const [username, setUsername] = useState<string>('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        // Сначала проверяем заголовки текущей страницы
        // (многие браузеры не дают читать заголовки текущего документа через JS, 
        // поэтому запрос к / все равно надежнее)
        const response = await fetch(window.location.origin, { method: 'HEAD' });
        
        const user = response.headers.get('Remote-User') || 
                     response.headers.get('remote-user') ||
                     response.headers.get('X-Remote-User');
        
        if (user) {
          console.log("User found in headers:", user);
          setUsername(user);
          localStorage.setItem('user_name', user);
          return;
        }

        // Если на главной не нашли, пробуем API
        const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
        const apiRes = await fetch(`${baseUrl}/task/all`);
        const apiUser = apiRes.headers.get('Remote-User') || apiRes.headers.get('remote-user');
        
        if (apiUser) {
          setUsername(apiUser);
          localStorage.setItem('user_name', apiUser);
        } else {
          const saved = localStorage.getItem('user_name');
          if (saved) setUsername(saved);
        }
      } catch (e) {
        console.error("Ошибка при получении пользователя:", e);
      }
    };
    fetchUser();
  }, []);

  const handleLogout = () => {
    window.location.href = 'https://auth.lytar.ru/logout?rd=https://pisar.lytar.ru';
  };

  return (
    <div className="space-y-2 md:space-y-4">
      <header className="flex flex-col items-center border-b border-border/50 pb-2 md:pb-4 relative">
        <div className="absolute right-0 top-0 flex items-center gap-4">
          {username && (
            <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground bg-secondary/50 px-3 py-1.5 rounded-full border border-border/40">
              <User className="w-3.5 h-3.5" />
              <span className="font-medium">{username}</span>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="p-2 text-muted-foreground hover:text-primary transition-colors flex items-center gap-2 text-sm font-medium"
            title="Выйти"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Выйти</span>
          </button>
        </div>
        <div className="flex flex-col items-center">
          <div className="relative w-48 h-48 md:w-64 md:h-64 -mt-6 md:-mt-8 flex items-center justify-center">
            <Image 
              src="/logo.png"
              alt="Писарь - Голос в текст"
              fill
              unoptimized
              className="object-contain"
              priority
            />
          </div>
        </div>
      </header>
      <nav className="flex p-1 bg-secondary/50 backdrop-blur-sm border border-border/40 rounded-xl md:rounded-2xl max-w-lg mx-auto shadow-sm">
        <button
          onClick={() => setActiveTab('upload')}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-2.5 rounded-lg md:rounded-xl transition-all duration-300",
            activeTab === 'upload' ? "bg-background text-primary shadow-md scale-[1.02] border border-border/20" : "hover:text-primary/80 text-muted-foreground"
          )}
        >
          <Upload className="w-3.5 h-3.5 md:w-4 md:h-4" />
          <span className="font-medium text-sm md:text-base">Загрузка</span>
        </button>
        <button
          onClick={() => setActiveTab('record')}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-2.5 rounded-lg md:rounded-xl transition-all duration-300",
            activeTab === 'record' ? "bg-background text-primary shadow-md scale-[1.02] border border-border/20" : "hover:text-primary/80 text-muted-foreground"
          )}
        >
          <Mic className="w-3.5 h-3.5 md:w-4 md:h-4" />
          <span className="font-medium text-sm md:text-base">Запись</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 md:gap-2 py-2 md:py-2.5 rounded-lg md:rounded-xl transition-all duration-300",
            activeTab === 'history' ? "bg-background text-primary shadow-md scale-[1.02] border border-border/20" : "hover:text-primary/80 text-muted-foreground"
          )}
        >
          <History className="w-3.5 h-3.5 md:w-4 md:h-4" />
          <span className="font-medium text-sm md:text-base">История</span>
        </button>
      </nav>

      <div className="min-h-[400px] md:min-h-[450px] border border-border/60 rounded-2xl md:rounded-3xl p-3 md:p-8 bg-card/80 backdrop-blur-md shadow-xl relative overflow-hidden">        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full -mr-16 -mt-16 blur-3xl" />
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
