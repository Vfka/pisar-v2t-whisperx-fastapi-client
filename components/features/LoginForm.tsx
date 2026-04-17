'use client';

import { useState, useEffect } from 'react';
import { saveAuth, isAuthenticated } from '../../lib/auth';
import { KeyRound, User, Loader2 } from 'lucide-react';

export default function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Автоматический вход для Nginx Auth (можно отключить, удалив этот useEffect)
  useEffect(() => {
    const skipLogin = true; // Установите в false, чтобы вернуть обычную форму
    
    if (skipLogin && !isAuthenticated()) {
      setIsLoading(true);
      // Сохраняем пустые или фиктивные данные, так как Nginx сам проверяет доступ
      saveAuth('nginx', 'authorized');
      window.location.reload();
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {    e.preventDefault();
    setIsLoading(true);
    
    // Сохраняем данные (в реальном приложении здесь была бы проверка через API)
    saveAuth(username, password);
    
    // Имитируем задержку для UX
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  return (
    <div className="w-full max-w-md p-8 space-y-6 bg-card border rounded-2xl shadow-lg">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Авторизация</h1>
        <p className="text-sm text-muted-foreground">
          Введите данные для доступа к WhisperX API
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="username">
            Логин
          </label>
          <div className="relative">
            <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <input
              id="username"
              type="text"
              placeholder="admin"
              required
              className="flex h-10 w-full rounded-md border border-input bg-background px-10 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="password">
            Пароль
          </label>
          <div className="relative">
            <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              required
              className="flex h-10 w-full rounded-md border border-input bg-background px-10 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
        >
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Войти'}
        </button>
      </form>
    </div>
  );
}
