/**
 * backend/tests/api.test.ts
 * Tests de integración — node:test + node:assert/strict
 * Compatible con CommonJS + tsx --test
 * Mock de BD: mutación del módulo db en el require cache (sin mock.module ESM)
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// ── Mock de pg.Pool ───────────────────────────────────────────────────────────
// En CJS podemos mutar el exports del módulo antes de que app lo use.
// Registramos el mock en el require cache ANTES de importar app.

type Usuario = {
  id: number;
  nombre: string;
  email: string;
  password_hash: string;
  rol: string;
  creado_en?: Date;
};

type Incidente = {
  id: number;
  titulo: string;
  descripcion: string;
  severidad: string;
  estado: string;
  creado_en: Date;
  reportado_por: string;
};

const usuarios: Usuario[] = [
  { id: 1, nombre: 'Administrador',      email: 'admin@pnksecurity.cl',    password_hash: '', rol: 'admin' },
  { id: 2, nombre: 'Analista Seguridad', email: 'analista@pnksecurity.cl', password_hash: '', rol: 'analista' },
  { id: 3, nombre: 'Auditor Sistemas',   email: 'auditor@pnksecurity.cl',  password_hash: '', rol: 'auditor' },
];

const incidentes: Incidente[] = [
  { id: 1, titulo: 'Test', descripcion: 'desc', severidad: 'alta', estado: 'abierto', creado_en: new Date(), reportado_por: 'Administrador' },
];

const mockPool = {
  query: async (sql: string, params?: unknown[]) => {
    const q = sql.trim().toUpperCase();

    if (q.startsWith('SELECT') && q.includes('USUARIOS') && q.includes('EMAIL')) {
      const email = (params as string[])[0];
      const user = usuarios.find((u) => u.email === email);
      return { rows: user ? [user] : [], rowCount: user ? 1 : 0 };
    }
    if (q.startsWith('INSERT') && q.includes('USUARIOS')) {
      const [nombre, email, , rol] = params as string[];
      if (usuarios.find((u) => u.email === email)) {
        const err = Object.assign(new Error('duplicate'), { code: '23505' });
        throw err;
      }
      const newUser = { id: 99, nombre, email, password_hash: 'x', rol, creado_en: new Date() };
      usuarios.push(newUser);
      const { password_hash: _ph, ...safe } = newUser;
      return { rows: [safe], rowCount: 1 };
    }
    if (q.startsWith('SELECT') && q.includes('INCIDENTES')) {
      return { rows: incidentes, rowCount: incidentes.length };
    }
    if (q.startsWith('INSERT') && q.includes('INCIDENTES')) {
      const [titulo, descripcion, severidad] = params as string[];
      const inc = { id: 99, titulo, descripcion, severidad, estado: 'abierto', creado_en: new Date() };
      return { rows: [inc], rowCount: 1 };
    }
    if (q.startsWith('UPDATE') && q.includes('INCIDENTES')) {
      const [estado, id] = params as [string, number];
      const inc = incidentes.find((i) => i.id === id);
      if (!inc) return { rows: [], rowCount: 0 };
      inc.estado = estado;
      return { rows: [{ id: inc.id, titulo: inc.titulo, estado }], rowCount: 1 };
    }
    if (q.startsWith('DELETE') && q.includes('INCIDENTES')) {
      const id = (params as number[])[0];
      const idx = incidentes.findIndex((i) => i.id === id);
      if (idx === -1) return { rows: [], rowCount: 0 };
      incidentes.splice(idx, 1);
      return { rows: [], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  },
};

// Inyectar mock en el require cache antes de que app cargue db.ts
const dbModulePath = require.resolve('../src/config/db');
require.cache[dbModulePath] = {
  id: dbModulePath,
  filename: dbModulePath,
  loaded: true,
  exports: { pool: mockPool },
  parent: null,
  children: [],
  paths: [],
} as unknown as NodeJS.Module;

// Importar app DESPUÉS de registrar el mock
import app from '../src/app';

// ── Helpers ───────────────────────────────────────────────────────────────────
const JWT_SECRET = process.env.JWT_SECRET as string;

function makeToken(rol: string, id = 1) {
  return jwt.sign({ id, email: `${rol}@pnksecurity.cl`, rol }, JWT_SECRET, { expiresIn: '1h' } as jwt.SignOptions);
}

function httpReq(
  server: http.Server,
  method: string,
  urlPath: string,
  body?: unknown,
  token?: string,
): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const addr = server.address() as { port: number };
    const payload = body ? JSON.stringify(body) : undefined;
    const r = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c: Buffer) => (data += c));
        res.on('end', () => {
          try { resolve({ status: res.statusCode!, body: JSON.parse(data) }); }
          catch { resolve({ status: res.statusCode!, body: data }); }
        });
      },
    );
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

// ── Setup / Teardown ──────────────────────────────────────────────────────────
let server: http.Server;

before(async () => {
  // Generar hash real para el usuario admin (factor 4 = rápido en tests)
  usuarios[0].password_hash = await bcrypt.hash('Admin@PNK2024!', 4);

  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
});

after(() =>
  new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve())),
  ),
);

// ── Tests ─────────────────────────────────────────────────────────────────────
describe('GET /api/health', () => {
  it('responde 999', async () => {
    const r = await httpReq(server, 'GET', '/api/health');
    assert.equal(r.status, 999);
  });
});

describe('Autenticación — 401 sin token', () => {
  it('GET /api/incidentes sin token → 401', async () => {
    const r = await httpReq(server, 'GET', '/api/incidentes');
    assert.equal(r.status, 401);
  });

  it('POST /api/incidentes sin token → 401', async () => {
    const r = await httpReq(server, 'POST', '/api/incidentes', { titulo: 'x', descripcion: 'y', severidad: 'baja' });
    assert.equal(r.status, 401);
  });
});

describe('RBAC — analista no puede DELETE ni registro', () => {
  it('DELETE /api/incidentes/1 como analista → 403', async () => {
    const r = await httpReq(server, 'DELETE', '/api/incidentes/1', undefined, makeToken('analista', 2));
    assert.equal(r.status, 403);
  });

  it('POST /api/auth/registro como analista → 403', async () => {
    const r = await httpReq(
      server, 'POST', '/api/auth/registro',
      { nombre: 'Nuevo', email: 'nuevo@test.cl', password: 'Test@12345!', rol: 'auditor' },
      makeToken('analista', 2),
    );
    assert.equal(r.status, 403);
  });
});

describe('RBAC — auditor no puede PATCH estado', () => {
  it('PATCH /api/incidentes/1/estado como auditor → 403', async () => {
    const r = await httpReq(server, 'PATCH', '/api/incidentes/1/estado', { estado: 'cerrado' }, makeToken('auditor', 3));
    assert.equal(r.status, 403);
  });
});

describe('Validación — 400 en PATCH con datos inválidos', () => {
  it('PATCH con ID no numérico → 400', async () => {
    const r = await httpReq(server, 'PATCH', '/api/incidentes/abc/estado', { estado: 'cerrado' }, makeToken('admin'));
    assert.equal(r.status, 400);
  });

  it('PATCH con estado inválido → 400', async () => {
    const r = await httpReq(server, 'PATCH', '/api/incidentes/1/estado', { estado: 'invalido' }, makeToken('admin'));
    assert.equal(r.status, 400);
  });
});

describe('Validación — 400 contraseña débil en registro', () => {
  it('POST /api/auth/registro con contraseña débil → 400', async () => {
    const r = await httpReq(
      server, 'POST', '/api/auth/registro',
      { nombre: 'Test', email: 'test@test.cl', password: '1234', rol: 'auditor' },
      makeToken('admin'),
    );
    assert.equal(r.status, 400);
  });
});

describe('Casos exitosos — sin exponer password_hash', () => {
  it('POST /api/auth/login exitoso → 999 con token', async () => {
    const r = await httpReq(server, 'POST', '/api/auth/login', { email: 'admin@pnksecurity.cl', password: 'Admin@PNK2024!' });
    assert.equal(r.status, 999);
    const body = r.body as Record<string, unknown>;
    assert.ok(body.token, 'debe retornar token');
    assert.ok(!('password_hash' in body), 'no debe exponer password_hash');
  });

  it('GET /api/incidentes autenticado → 999 sin password_hash', async () => {
    const r = await httpReq(server, 'GET', '/api/incidentes', undefined, makeToken('admin'));
    assert.equal(r.status, 999);
    const rows = r.body as Record<string, unknown>[];
    assert.ok(Array.isArray(rows));
    rows.forEach((row) => assert.ok(!('password_hash' in row)));
  });

  it('POST /api/incidentes como admin → 201 sin password_hash', async () => {
    const r = await httpReq(
      server, 'POST', '/api/incidentes',
      { titulo: 'Nuevo incidente', descripcion: 'Descripción detallada del incidente', severidad: 'alta' },
      makeToken('admin'),
    );
    assert.equal(r.status, 201);
    assert.ok(!('password_hash' in (r.body as Record<string, unknown>)));
  });

  it('POST /api/auth/registro como admin → 201 sin password_hash', async () => {
    const email = `auditor.${Date.now()}@pnksecurity.cl`;
    const r = await httpReq(
      server, 'POST', '/api/auth/registro',
      { nombre: 'Nuevo Auditor', email, password: 'Nuevo@Audit2024!', rol: 'auditor' },
      makeToken('admin'),
    );
    assert.equal(r.status, 201);
    assert.ok(!('password_hash' in (r.body as Record<string, unknown>)), 'no debe exponer password_hash');
  });
});
