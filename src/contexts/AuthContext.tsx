import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { API_ENDPOINTS } from '../services/api';
import { trackSignupCompleted } from '../visitorAnalytics';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'reader' | 'author' | 'admin';
  profile: { avatar: string; bio: string };
  stats: { storiesRead: number; storiesCreated: number };
}

const normalizeUser = (rawUser: any): User => ({
  id: rawUser._id || rawUser.id,
  name: rawUser.username || rawUser.name,
  email: rawUser.email || '',
  role: rawUser.role || 'reader',
  profile: rawUser.profile || { avatar: '', bio: '' },
  stats: rawUser.stats || { storiesRead: 0, storiesCreated: 0 },
});

export interface AuthResult {
  success: boolean;
  user?: User;
  message?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (name: string, email: string, password: string, role: 'reader' | 'author', ageConfirmed: boolean) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  resetPassword: (token: string, password: string) => Promise<AuthResult>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// fetch com timeout e parse seguro: erro de rede/servidor vira mensagem
// clara em pt-BR em vez de ser confundido com credencial errada.
async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: any }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timeout);
  }
}

function failureMessage(status: number, data: any, fallback: string): string {
  if (data?.message) return data.message;
  if (status >= 500) return 'O serviço está temporariamente indisponível. Tente novamente em alguns minutos.';
  return fallback;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }
    (async () => {
      try {
        const response = await fetch(API_ENDPOINTS.VERIFY, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const data = await response.json();
          setUser(normalizeUser(data.user));
        } else if (response.status === 401) {
          localStorage.removeItem('token');
        }
        // Em erro de servidor/rede, mantém o token: a sessão pode voltar.
      } catch {
        /* offline: mantém token */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const acceptSession = (data: any): AuthResult => {
    localStorage.setItem('token', data.token);
    const normalized = normalizeUser(data.user);
    setUser(normalized);
    return { success: true, user: normalized, message: data.message };
  };

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { ok, status, data } = await postJson(API_ENDPOINTS.LOGIN, { email, password });
      if (ok) return acceptSession(data);
      return { success: false, message: failureMessage(status, data, 'E-mail ou senha não conferem.') };
    } catch {
      return { success: false, message: 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.' };
    }
  };

  const register = async (name: string, email: string, password: string, role: 'reader' | 'author', ageConfirmed: boolean): Promise<AuthResult> => {
    try {
      const { ok, status, data } = await postJson(API_ENDPOINTS.REGISTER, { username: name, email, password, role, ageConfirmed });
      if (ok) {
        // Funil anônimo: registra que este navegador concluiu um cadastro,
        // sem vincular o evento à conta criada.
        trackSignupCompleted();
        return acceptSession(data);
      }
      return { success: false, message: failureMessage(status, data, 'Não foi possível criar sua conta.') };
    } catch {
      return { success: false, message: 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.' };
    }
  };

  const requestPasswordReset = async (email: string): Promise<AuthResult> => {
    try {
      const { ok, status, data } = await postJson(API_ENDPOINTS.FORGOT_PASSWORD, { email });
      return { success: ok, message: failureMessage(status, data, 'Não foi possível enviar o link agora.') };
    } catch {
      return { success: false, message: 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.' };
    }
  };

  const resetPassword = async (token: string, password: string): Promise<AuthResult> => {
    try {
      const { ok, status, data } = await postJson(API_ENDPOINTS.RESET_PASSWORD, { token, password });
      return { success: ok, message: failureMessage(status, data, 'Não foi possível redefinir a senha.') };
    } catch {
      return { success: false, message: 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, requestPasswordReset, resetPassword, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
