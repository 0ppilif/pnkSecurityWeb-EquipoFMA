import { useState } from 'react';
import { api } from '../services/api';
import { validarEmail } from '../utils/validaciones';
import type { Sesion } from '../types';

interface Props {
  onLogin: (sesion: Sesion) => void;
}

const ROLES_PRUEBA = [
  { label: 'Admin',    email: 'admin@pnksecurity.cl',    password: 'Admin@PNK2024!',    badge: 'badge-admin' },
  { label: 'Analista', email: 'analista@pnksecurity.cl', password: 'Analista@PNK2024!', badge: 'badge-analista' },
  { label: 'Auditor',  email: 'auditor@pnksecurity.cl',  password: 'Auditor@PNK2024!',  badge: 'badge-auditor' },
];

export default function Login({ onLogin }: Props) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const emailVal = validarEmail(email);
    if (!emailVal.ok) { setError(emailVal.message); return; }
    if (!password)    { setError('La contraseña es requerida'); return; }

    setLoading(true);
    try {
      const sesion = await api.login(email, password);
      onLogin(sesion);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function loginRapido(e: string, p: string) {
    setEmail(e);
    setPassword(p);
    setError('');
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">
          <h1>🔒 PNKSecurity</h1>
          <p>Sistema de Gestión de Incidentes de Seguridad</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            {error && <div className="alert alert-error">{error}</div>}

            <div>
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email" type="email" autoComplete="email"
                value={email} onChange={e => setEmail(e.target.value)}
                placeholder="usuario@pnksecurity.cl"
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="password">Contraseña</label>
              <input
                id="password" type="password" autoComplete="current-password"
                value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••"
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? <><span className="spinner" style={{ marginRight: 8 }} />Ingresando…</> : 'Iniciar sesión'}
            </button>
          </form>

          <div className="quick-logins">
            <p>Acceso rápido (entorno de pruebas)</p>
            <div className="quick-logins-grid">
              {ROLES_PRUEBA.map(r => (
                <button
                  key={r.label}
                  className="btn-ghost"
                  onClick={() => loginRapido(r.email, r.password)}
                  disabled={loading}
                  title={r.email}
                >
                  <span className={`badge ${r.badge}`}>{r.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
