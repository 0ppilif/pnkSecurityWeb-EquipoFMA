import { formatearErrorHttp } from '../utils/validaciones';
import type { Incidente, Sesion } from '../types';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

function getToken(): string | null {
  try {
    const raw = localStorage.getItem('pnk_sesion');
    if (!raw) return null;
    return (JSON.parse(raw) as Sesion).token;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (res.status === 204) return undefined as T;

  let body: unknown;
  try { body = await res.json(); } catch { body = null; }

  if (!res.ok) {
    throw Object.assign(
      new Error(formatearErrorHttp(res.status, body)),
      { status: res.status, body },
    );
  }

  return body as T;
}

export const api = {
  login(email: string, password: string) {
    return request<Sesion>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  registrarUsuario(data: { nombre: string; email: string; password: string; rol: string }) {
    return request<{ id: number; nombre: string; email: string; rol: string }>('/api/auth/registro', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getIncidentes() {
    return request<Incidente[]>('/api/incidentes');
  },

  crearIncidente(data: { titulo: string; descripcion: string; severidad: string }) {
    return request<Incidente>('/api/incidentes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  patchEstado(id: number, estado: string) {
    return request<{ id: number; titulo: string; estado: string }>(`/api/incidentes/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    });
  },

  eliminarIncidente(id: number) {
    return request<void>(`/api/incidentes/${id}`, { method: 'DELETE' });
  },
};
