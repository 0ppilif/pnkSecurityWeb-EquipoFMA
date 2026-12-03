import { z } from 'zod';

const passwordPolicy = z
  .string()
  .min(10, 'Mínimo 10 caracteres')
  .regex(/[A-Z]/, 'Debe contener al menos una mayúscula')
  .regex(/[a-z]/, 'Debe contener al menos una minúscula')
  .regex(/[0-9]/, 'Debe contener al menos un número')
  .regex(/[^A-Za-z0-9]/, 'Debe contener al menos un símbolo');

export const loginSchema = z
  .object({
    email:    z.string().email(),
    password: z.string().min(1),
  })
  .strict();

export const registroSchema = z
  .object({
    nombre:   z.string().min(2).max(200),
    email:    z.string().email(),
    password: passwordPolicy,
    rol:      z.enum(['admin', 'analista', 'auditor']),
  })
  .strict();

export const crearIncidenteSchema = z
  .object({
    titulo:      z.string().min(3).max(200),
    descripcion: z.string().min(10),
    severidad:   z.enum(['baja', 'media', 'alta', 'critica']),
  })
  .strict();

export const patchEstadoSchema = z
  .object({
    estado: z.enum(['abierto', 'en_revision', 'cerrado']),
  })
  .strict();

export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, 'ID debe ser numérico')
    .transform(Number)
    .refine((n) => Number.isInteger(n) && n > 0, 'ID debe ser entero positivo'),
});
