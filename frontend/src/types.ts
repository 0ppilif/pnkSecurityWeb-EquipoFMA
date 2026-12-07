export type Rol = 'admin' | 'analista' | 'auditor';
export type Severidad = 'baja' | 'media' | 'alta' | 'critica';
export type EstadoIncidente = 'abierto' | 'en_revision' | 'cerrado';

export interface Sesion {
  token: string;
  nombre: string;
  rol: Rol;
}

export interface Incidente {
  id: number;
  titulo: string;
  descripcion: string;
  severidad: Severidad;
  estado: EstadoIncidente;
  creado_en: string;
  reportado_por: string;
}

export interface ApiError {
  message: string;
  status: number;
}
