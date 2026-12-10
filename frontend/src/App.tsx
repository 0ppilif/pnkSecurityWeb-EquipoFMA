import { useState, useEffect } from 'react';
import Login from './components/Login';
import DashboardIncidentes from './components/DashboardIncidentes';
import type { Sesion } from './types';

const STORAGE_KEY = 'pnk_sesion';

function cargarSesion(): Sesion | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Sesion) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [sesion, setSesion] = useState<Sesion | null>(cargarSesion);

  useEffect(() => {
    if (sesion) localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion));
    else        localStorage.removeItem(STORAGE_KEY);
  }, [sesion]);

  function handleLogin(s: Sesion) { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); setSesion(s); }
  function handleLogout()         { localStorage.removeItem(STORAGE_KEY); setSesion(null); }

  if (!sesion) return <Login onLogin={handleLogin} />;

  return (
    <DashboardIncidentes
      sesion={sesion}
      onLogout={handleLogout}
    />
  );
}
