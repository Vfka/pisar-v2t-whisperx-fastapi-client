export const getAuthHeader = () => {
  return null;
};

export const getUserName = () => {
  if (typeof window === 'undefined') return null;
  // В клиентском приложении за шлюзом мы не можем напрямую прочитать Remote-User заголовок из JS,
  // но мы можем попросить бэкенд вернуть его или использовать куки, если они доступны.
  // Однако, согласно гиду, шлюз прокидывает заголовок на бэкенд.
  // Для фронтенда обычно делают эндпоинт /api/me.
  return localStorage.getItem('user_name') || 'Пользователь';
};

export const saveAuth = (user: string, pass: string) => {
  // Больше не требуется для Nginx Auth
};

export const clearAuth = () => {
  // Больше не требуется для Nginx Auth
};

export const isAuthenticated = () => {
  return true; // Всегда true, так как проверку делает Nginx
};
