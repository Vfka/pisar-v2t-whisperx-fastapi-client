export const getAuthHeader = () => {
  if (typeof window === 'undefined') return null;
  const auth = localStorage.getItem('whisper_auth');
  return auth ? `Basic ${auth}` : null;
};

export const saveAuth = (user: string, pass: string) => {
  const encoded = btoa(`${user}:${pass}`);
  localStorage.setItem('whisper_auth', encoded);
};

export const clearAuth = () => {
  localStorage.removeItem('whisper_auth');
};

export const isAuthenticated = () => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('whisper_auth');
};
