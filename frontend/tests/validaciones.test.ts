/**
 * frontend/tests/validaciones.test.ts
 * Tests unitarios — node:test + node:assert/strict (sin dependencias externas)
 * Ejecutar: npm test  (node --import tsx/esm --test tests/*.test.ts)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  validarEmail,
  validarPassword,
  validarTituloIncidente,
  validarDescripcion,
  validarNombre,
  formatearErrorHttp,
} from '../src/utils/validaciones.ts';

// ── validarEmail ──────────────────────────────────────────────────────────────
describe('validarEmail', () => {
  it('acepta email válido', () => {
    assert.ok(validarEmail('admin@pnksecurity.cl').ok);
  });
  it('rechaza email vacío', () => {
    const r = validarEmail('');
    assert.ok(!r.ok);
    assert.match(r.message, /requerido/i);
  });
  it('rechaza email sin @', () => {
    assert.ok(!validarEmail('sinArroba.cl').ok);
  });
  it('rechaza email sin dominio', () => {
    assert.ok(!validarEmail('usuario@').ok);
  });
});

// ── validarPassword ───────────────────────────────────────────────────────────
describe('validarPassword', () => {
  it('acepta contraseña que cumple política', () => {
    assert.ok(validarPassword('Admin@PNK2024!').ok);
  });
  it('rechaza contraseña corta (< 10 chars)', () => {
    const r = validarPassword('Ab1!');
    assert.ok(!r.ok);
    assert.match(r.message, /10/);
  });
  it('rechaza sin mayúscula', () => {
    assert.ok(!validarPassword('admin@pnk2024!').ok);
  });
  it('rechaza sin minúscula', () => {
    assert.ok(!validarPassword('ADMIN@PNK2024!').ok);
  });
  it('rechaza sin número', () => {
    assert.ok(!validarPassword('Admin@PNKsec!').ok);
  });
  it('rechaza sin símbolo', () => {
    assert.ok(!validarPassword('AdminPNK2024A').ok);
  });
});

// ── validarTituloIncidente ────────────────────────────────────────────────────
describe('validarTituloIncidente', () => {
  it('acepta título válido', () => {
    assert.ok(validarTituloIncidente('SQL Injection detectada').ok);
  });
  it('rechaza título vacío', () => {
    assert.ok(!validarTituloIncidente('').ok);
  });
  it('rechaza título de 2 caracteres', () => {
    const r = validarTituloIncidente('AB');
    assert.ok(!r.ok);
    assert.match(r.message, /3/);
  });
  it('rechaza título de más de 200 caracteres', () => {
    assert.ok(!validarTituloIncidente('A'.repeat(201)).ok);
  });
  it('rechaza título solo espacios', () => {
    assert.ok(!validarTituloIncidente('   ').ok);
  });
});

// ── validarDescripcion ────────────────────────────────────────────────────────
describe('validarDescripcion', () => {
  it('acepta descripción válida', () => {
    assert.ok(validarDescripcion('Descripción detallada del incidente de seguridad.').ok);
  });
  it('rechaza descripción vacía', () => {
    assert.ok(!validarDescripcion('').ok);
  });
  it('rechaza descripción de 9 caracteres', () => {
    const r = validarDescripcion('123456789');
    assert.ok(!r.ok);
    assert.match(r.message, /10/);
  });
  it('rechaza descripción solo espacios', () => {
    assert.ok(!validarDescripcion('          ').ok);
  });
});

// ── validarNombre ─────────────────────────────────────────────────────────────
describe('validarNombre', () => {
  it('acepta nombre válido', () => {
    assert.ok(validarNombre('Ana García').ok);
  });
  it('rechaza nombre vacío', () => {
    assert.ok(!validarNombre('').ok);
  });
  it('rechaza nombre de 1 carácter', () => {
    assert.ok(!validarNombre('A').ok);
  });
});

// ── formatearErrorHttp ────────────────────────────────────────────────────────
describe('formatearErrorHttp', () => {
  it('401 → mensaje de sesión expirada', () => {
    const msg = formatearErrorHttp(401, null);
    assert.match(msg, /sesi[oó]n/i);
  });

  it('403 → mensaje de permiso denegado', () => {
    const msg = formatearErrorHttp(403, null);
    assert.match(msg, /permiso/i);
  });

  it('409 → mensaje de email duplicado', () => {
    const msg = formatearErrorHttp(409, null);
    assert.match(msg, /registrado/i);
  });

  it('400 con fieldErrors de Zod → concatena mensajes', () => {
    const body = {
      error: {
        fieldErrors: { password: ['Mínimo 10 caracteres', 'Debe contener símbolo'] },
        formErrors: [],
      },
    };
    const msg = formatearErrorHttp(400, body);
    assert.match(msg, /10 caracteres/);
    assert.match(msg, /símbolo/);
  });

  it('400 con error string → devuelve el string', () => {
    const msg = formatearErrorHttp(400, { error: 'Campo requerido' });
    assert.equal(msg, 'Campo requerido');
  });

  it('500 → mensaje genérico', () => {
    const msg = formatearErrorHttp(500, null);
    assert.match(msg, /inesperado/i);
  });
});
