import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import {
  validarTituloIncidente,
  validarDescripcion,
} from '../utils/validaciones';
import RegistroUsuario from './RegistroUsuario';
import type { Incidente, Sesion, Severidad, EstadoIncidente } from '../types';

interface Props {
  sesion: Sesion;
  onLogout: () => void;
}

const SEVERIDADES: Severidad[]       = ['baja', 'media', 'alta', 'critica'];
const ESTADOS: EstadoIncidente[]     = ['abierto', 'en_revision', 'cerrado'];

export default function DashboardIncidentes({ sesion, onLogout }: Props) {
  const [incidentes, setIncidentes]   = useState<Incidente[]>([]);
  const [loading, setLoading]         = useState(true);
  const [globalMsg, setGlobalMsg]     = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filtros
  const [filtroEstado, setFiltroEstado]       = useState('');
  const [filtroSeveridad, setFiltroSeveridad] = useState('');

  // Formulario nuevo incidente
  const [form, setForm]         = useState({ titulo: '', descripcion: '', severidad: 'media' as Severidad });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Modal registro usuario
  const [showRegistro, setShowRegistro] = useState(false);

  const flash = (type: 'success' | 'error', text: string) => {
    setGlobalMsg({ type, text });
    setTimeout(() => setGlobalMsg(null), 4000);
  };

  const cargarIncidentes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getIncidentes();
      setIncidentes(data);
    } catch (err) {
      flash('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargarIncidentes(); }, [cargarIncidentes]);

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    const t = validarTituloIncidente(form.titulo);
    if (!t.ok) { setFormError(t.message); return; }
    const d = validarDescripcion(form.descripcion);
    if (!d.ok) { setFormError(d.message); return; }

    setFormLoading(true);
    try {
      await api.crearIncidente(form);
      setForm({ titulo: '', descripcion: '', severidad: 'media' });
      setShowForm(false);
      flash('success', 'Incidente reportado correctamente.');
      await cargarIncidentes();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handlePatchEstado(id: number, estado: string) {
    try {
      await api.patchEstado(id, estado);
      setIncidentes(prev => prev.map(i => i.id === id ? { ...i, estado: estado as EstadoIncidente } : i));
    } catch (err) {
      flash('error', (err as Error).message);
    }
  }

  async function handleEliminar(id: number, titulo: string) {
    if (!confirm(`¿Eliminar el incidente "${titulo}"? Esta acción no se puede deshacer.`)) return;
    try {
      await api.eliminarIncidente(id);
      setIncidentes(prev => prev.filter(i => i.id !== id));
      flash('success', 'Incidente eliminado.');
    } catch (err) {
      flash('error', (err as Error).message);
    }
  }

  const filtrados = incidentes.filter(i =>
    (!filtroEstado    || i.estado    === filtroEstado) &&
    (!filtroSeveridad || i.severidad === filtroSeveridad),
  );

  const puedeCrear   = sesion.rol === 'admin' || sesion.rol === 'analista';
  const puedePatch   = sesion.rol === 'admin' || sesion.rol === 'analista';
  const puedeEliminar = sesion.rol === 'admin';

  return (
    <>
      {/* Topbar */}
      <header className="topbar">
        <span className="topbar-brand">🔒 PNKSecurity</span>
        <div className="topbar-user">
          <span className="text-muted text-sm">{sesion.nombre}</span>
          <span className={`badge badge-${sesion.rol}`}>{sesion.rol}</span>
          {sesion.rol === 'admin' && (
            <button className="btn-secondary" onClick={() => setShowRegistro(true)}>
              + Usuario
            </button>
          )}
          <button className="btn-ghost" onClick={onLogout}>Cerrar sesión</button>
        </div>
      </header>

      <main className="layout">
        {/* Alerta global */}
        {globalMsg && (
          <div className={`alert alert-${globalMsg.type === 'success' ? 'success' : 'error'}`}>
            {globalMsg.text}
          </div>
        )}

        {/* Cabecera sección */}
        <div className="section-header">
          <span className="section-title">Incidentes de seguridad</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-ghost" onClick={cargarIncidentes} disabled={loading} title="Actualizar">
              {loading ? <span className="spinner" /> : '↻ Actualizar'}
            </button>
            {puedeCrear && (
              <button className="btn-primary" onClick={() => { setShowForm(s => !s); setFormError(''); }}>
                {showForm ? 'Cancelar' : '+ Reportar incidente'}
              </button>
            )}
          </div>
        </div>

        {/* Formulario nuevo incidente */}
        {showForm && puedeCrear && (
          <div className="card mt-16" style={{ marginBottom: 20 }}>
            <p className="section-title" style={{ marginBottom: 14 }}>Nuevo incidente</p>
            <form onSubmit={handleCrear} className="form-grid" noValidate>
              {formError && <div className="alert alert-error">{formError}</div>}
              <div>
                <label>Título</label>
                <input
                  type="text" value={form.titulo} placeholder="Descripción breve del incidente"
                  onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  disabled={formLoading}
                />
              </div>
              <div>
                <label>Descripción detallada</label>
                <textarea
                  value={form.descripcion} placeholder="Explica el incidente con detalle (mín. 10 caracteres)"
                  onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                  disabled={formLoading}
                />
              </div>
              <div>
                <label>Severidad</label>
                <select
                  value={form.severidad}
                  onChange={e => setForm(f => ({ ...f, severidad: e.target.value as Severidad }))}
                  disabled={formLoading}
                >
                  {SEVERIDADES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={formLoading}>
                  {formLoading ? <><span className="spinner" style={{ marginRight: 6 }} />Enviando…</> : 'Reportar'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filtros */}
        <div className="filters">
          <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
            <option value="">Todos los estados</option>
            {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filtroSeveridad} onChange={e => setFiltroSeveridad(e.target.value)}>
            <option value="">Todas las severidades</option>
            {SEVERIDADES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {(filtroEstado || filtroSeveridad) && (
            <button className="btn-ghost" onClick={() => { setFiltroEstado(''); setFiltroSeveridad(''); }}>
              ✕ Limpiar
            </button>
          )}
        </div>

        {/* Tabla */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <span className="spinner" />
            </div>
          ) : filtrados.length === 0 ? (
            <p style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>
              No hay incidentes{filtroEstado || filtroSeveridad ? ' con los filtros aplicados' : ''}.
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Título</th>
                  <th>Severidad</th>
                  <th>Estado</th>
                  <th>Reportado por</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map(inc => (
                  <tr key={inc.id}>
                    <td className="text-muted">{inc.id}</td>
                    <td>
                      <strong>{inc.titulo}</strong>
                      <p className="text-muted text-sm" style={{ marginTop: 2 }}>{inc.descripcion}</p>
                    </td>
                    <td><span className={`badge badge-${inc.severidad}`}>{inc.severidad}</span></td>
                    <td>
                      {puedePatch ? (
                        <select
                          value={inc.estado}
                          onChange={e => handlePatchEstado(inc.id, e.target.value)}
                          style={{ width: 'auto', padding: '4px 8px' }}
                          title={!puedePatch ? 'Sin permiso para cambiar estado' : undefined}
                        >
                          {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <span className={`badge badge-${inc.estado}`}>{inc.estado}</span>
                      )}
                    </td>
                    <td className="text-muted text-sm">{inc.reportado_por}</td>
                    <td className="text-muted text-sm">
                      {new Date(inc.creado_en).toLocaleDateString('es-CL')}
                    </td>
                    <td>
                      {puedeEliminar ? (
                        <button
                          className="btn-danger"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => handleEliminar(inc.id, inc.titulo)}
                        >
                          Eliminar
                        </button>
                      ) : (
                        <span
                          className="text-muted text-sm"
                          title={`El rol "${sesion.rol}" no puede eliminar incidentes`}
                          style={{ cursor: 'help' }}
                        >
                          🔒 Sin permiso
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <p className="text-muted text-sm" style={{ marginTop: 10 }}>
          {filtrados.length} incidente{filtrados.length !== 1 ? 's' : ''} mostrado{filtrados.length !== 1 ? 's' : ''}
          {(filtroEstado || filtroSeveridad) ? ` (filtrado de ${incidentes.length} total)` : ''}
        </p>
      </main>

      {/* Modal registro usuario */}
      {showRegistro && (
        <RegistroUsuario
          onClose={() => setShowRegistro(false)}
          onCreado={nombre => {
            setShowRegistro(false);
            flash('success', `Usuario "${nombre}" registrado correctamente.`);
          }}
        />
      )}
    </>
  );
}
