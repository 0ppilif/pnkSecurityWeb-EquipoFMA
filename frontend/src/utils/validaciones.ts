export interface ValidationResult {
  ok: boolean;
  message: string;
}

export function validarEmail(email: string): ValidationResult {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email.trim()) return { ok: false, message: 'El email es requerido' };
  if (!re.test(email)) return { ok: false, message: 'Formato de email inválido' };
  return { ok: true, message: '' };
}

export function validarPassword(password: string): ValidationResult {
  if (password.length < 10)       return { ok: false, message: 'Mínimo 10 caracteres' };
  if (!/[A-Z]/.test(password))    return { ok: false, message: 'Debe contener al menos una mayúscula' };
  if (!/[a-z]/.test(password))    return { ok: false, message: 'Debe contener al menos una minúscula' };
  if (!/[0-9]/.test(password))    return { ok: false, message: 'Debe contener al menos un número' };
  if (!/[^A-Za-z0-9]/.test(password)) return { ok: false, message: 'Debe contener al menos un símbolo' };
  return { ok: true, message: '' };
}

export function validarTituloIncidente(titulo: string): ValidationResult {
  if (!titulo.trim())        return { ok: false, message: 'El título es requerido' };
  if (titulo.trim().length < 3)  return { ok: false, message: 'Mínimo 3 caracteres' };
  if (titulo.length > 200)  return { ok: false, message: 'Máximo 200 caracteres' };
  return { ok: true, message: '' };
}

export function validarDescripcion(descripcion: string): ValidationResult {
  if (!descripcion.trim())       return { ok: false, message: 'La descripción es requerida' };
  if (descripcion.trim().length < 10) return { ok: false, message: 'Mínimo 10 caracteres' };
  return { ok: true, message: '' };
}

export function validarNombre(nombre: string): ValidationResult {
  if (!nombre.trim())       return { ok: false, message: 'El nombre es requerido' };
  if (nombre.trim().length < 2) return { ok: false, message: 'Mínimo 2 caracteres' };
  return { ok: true, message: '' };
}

/** Formatea errores HTTP del backend en mensajes legibles para el usuario */
export function formatearErrorHttp(status: number, body: unknown): string {
  if (status === 401) return 'Sesión expirada o credenciales inválidas. Inicia sesión nuevamente.';
  if (status === 403) return 'No tienes permiso para realizar esta acción.';
  if (status === 409) return 'El email ya está registrado.';

  if (status === 400 && body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    const err = b.error;
    if (err && typeof err === 'object') {
      const flat = err as { fieldErrors?: Record<string, string[]>; formErrors?: string[] };
      const fieldMsgs = Object.values(flat.fieldErrors ?? {}).flat();
      const formMsgs  = flat.formErrors ?? [];
      const all = [...formMsgs, ...fieldMsgs];
      if (all.length) return all.join(' · ');
    }
    if (typeof err === 'string') return err;
  }

  return 'Error inesperado. Intenta nuevamente.';
}
