import { useState } from 'react';
import { api } from '../services/api';
import {
  validarNombre,
  validarEmail,
  validarPassword,
} from '../utils/validaciones';

interface Props {
  onClose: () => void;
  onCreado: (nombre: string) => void;
}

const ROLES = ['admin', 'analista', 'auditor'] as const;

export default function RegistroUsuario({ onClose, onCreado }: Props) {
  const [form, setForm] = useState({ nombre: '', email: '', password: '', rol: 'analista' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const checks = [
      validarNombre(form.nombre),
      validarEmail(form.email),
      validarPassword(form.password),
    ];
    const fail = checks.find(c => !c.ok);
    if (fail) { setError(fail.message); return; }

    setLoading(true);
    try {
      const u = await api.registrarUsuario(form);
      onCreado(u.nombre);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Registrar nuevo usuario</span>
          <button className="btn-ghost" onClick={onClose} disabled={loading}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          {error && <div className="alert alert-error">{error}</div>}

          <div>
            <label>Nombre completo</label>
            <input
              type="text" value={form.nombre} placeholder="Nombre Apellido"
              onChange={e => set('nombre', e.target.value)} disabled={loading}
            />
          </div>

          <div>
            <label>Correo electrónico</label>
            <input
              type="email" value={form.email} placeholder="usuario@pnksecurity.cl"
              onChange={e => set('email', e.target.value)} disabled={loading}
            />
          </div>

          <div>
            <label>Contraseña <span className="text-muted text-sm">(mín. 10 car., mayús., minús., número, símbolo)</span></label>
            <input
              type="password" value={form.password} placeholder="••••••••••"
              onChange={e => set('password', e.target.value)} disabled={loading}
            />
          </div>

          <div>
            <label>Rol</label>
            <select value={form.rol} onChange={e => set('rol', e.target.value)} disabled={loading}>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={loading}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" style={{ marginRight: 6 }} />Registrando…</> : 'Registrar usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
