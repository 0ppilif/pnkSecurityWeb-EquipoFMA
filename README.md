# PNKSecurity

## CI3064 — Desarrollo Seguro

PNKSecurity es una aplicación web utilizada como **caso de estudio práctico** en la asignatura **Desarrollo Seguro (CI3064)**.

---

## Arquitectura — Unidad 3

```
pnkSecurityWeb-EquipoFMA/
├── backend/                  # API REST — Node.js + Express + TypeScript + PostgreSQL
│   ├── sql/
│   │   ├── 01_schema.sql     # Esquema de BD (tablas, constraints, CHECK)
│   │   └── 02_roles_y_datos.sql  # Rol mínimo privilegio + usuarios + incidentes semilla
│   ├── src/
│   │   ├── config/db.ts      # pg.Pool con variables de entorno
│   │   ├── middlewares/
│   │   │   ├── auth.ts       # JWT (verificarToken) + RBAC (autorizarRoles)
│   │   │   └── errorHandler.ts  # Errores centralizados sin trazas en producción
│   │   ├── schemas/
│   │   │   └── seguridad.schemas.ts  # Validación Zod estricta + política de contraseña
│   │   ├── routes/
│   │   │   ├── auth.routes.ts        # POST /api/auth/login, POST /api/auth/registro
│   │   │   └── incidentes.routes.ts  # GET/POST/PATCH/DELETE /api/incidentes
│   │   ├── app.ts            # Express + helmet + cors + json limit
│   │   └── server.ts         # Entry point HTTP
│   └── tests/api.test.ts     # 13 tests de integración (node:test, sin BD real)
│
├── frontend/                 # SPA — React + TypeScript + Vite
│   ├── src/
│   │   ├── services/api.ts   # Cliente fetch con JWT y manejo de errores
│   │   ├── utils/validaciones.ts  # Validaciones puras reutilizables
│   │   ├── components/
│   │   │   ├── Login.tsx              # Formulario de login + accesos rápidos por rol
│   │   │   ├── DashboardIncidentes.tsx  # Tabla, filtros, CRUD de incidentes
│   │   │   └── RegistroUsuario.tsx    # Modal de registro (solo admin)
│   │   ├── App.tsx           # Gestión de sesión (localStorage) + navegación
│   │   └── types.ts          # Tipos compartidos del dominio
│   └── tests/validaciones.test.ts  # 28 tests unitarios (node:test nativo)
│
├── Jenkinsfile               # Pipeline CI/CD para el frontend
└── Script_BD/                # SQL original de la versión PHP (referencia histórica)
```

---

## Vulnerabilidades corregidas (vs. versión PHP — Unidad 2)

| Vulnerabilidad | Versión PHP | Versión Node.js |
|---|---|---|
| SQL Injection | Concatenación directa en queries | Queries parametrizadas (`$1, $2`) |
| Contraseñas en texto plano | `password='admin01'` en BD | bcrypt factor 12 |
| Credenciales hardcodeadas | `root` sin password en `setup.php` | Variables de entorno (`.env`) |
| Sin roles ni RBAC | Campo libre sin control | JWT + middleware `autorizarRoles` |
| Sin headers de seguridad | Sin headers HTTP | `helmet()` activa 11 headers |
| XSS en comentarios | `echo` sin escapar | React escapa por defecto |
| Sin validación de entrada | Sin sanitización | Zod `.strict()` en backend + validaciones en frontend |

---

## Requisitos

- Node.js >= 22
- PostgreSQL >= 14
- npm >= 10

---

## Instalación local

### 1. Base de datos

```bash
# Crear esquema
psql -U postgres -f backend/sql/01_schema.sql

# Crear rol, permisos y datos semilla
psql -U postgres -d pnksecurity -f backend/sql/02_roles_y_datos.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env      # Editar con tus credenciales reales
npm install
npm run dev               # http://localhost:3000
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:3000
npm install
npm run dev               # http://localhost:5173
```

---

## Usuarios de prueba

| Email | Contraseña | Rol |
|---|---|---|
| admin@pnksecurity.cl | Admin@PNK2024! | admin |
| analista@pnksecurity.cl | Analista@PNK2024! | analista |
| auditor@pnksecurity.cl | Auditor@PNK2024! | auditor |

---

## Pruebas automatizadas

```bash
# Backend — 13 tests de integración (mock de BD, sin PostgreSQL)
cd backend && npm test

# Frontend — 28 tests unitarios de validaciones
cd frontend && npm test
```

---

## Build de producción

```bash
cd frontend
npm run build   # Genera frontend/dist/
```

---

## Pipeline CI/CD (Jenkinsfile)

El `Jenkinsfile` en la raíz define el pipeline para el frontend:

| Etapa | Descripción |
|---|---|
| Obtener codigo | `checkout scm` |
| Instalar | `npm ci` en `frontend/` |
| Probar | `npm test` — falla el pipeline si hay tests rotos |
| Construir | `npm run build` + escribe `dist/version.txt` con el commit SHA |
| Publicar | `rsync` vía SSH al servidor con `sshagent(credentials: ['pnk-front-ssh'])` |
| Comprobar | `curl` verifica HTTP 200 y que `/version.txt` coincide con el commit |

Variables de entorno a configurar en Jenkins:
- `DEPLOY_HOST` — IP privada del servidor frontend
- `DEPLOY_USER` — usuario SSH de despliegue
- `VITE_API_URL` — URL del backend en producción
- `NODE_OPTIONS` — `--max-old-space-size=384` (optimizado para EC2 con poca RAM)

Credencial SSH requerida en Jenkins: `pnk-front-ssh`

---

## Seguridad del repositorio

No incluir en el repositorio:
- Contraseñas reales
- Tokens o claves API
- Archivos `.env` con valores de producción
- Certificados (`.pem`)

Los archivos `.env` están en `.gitignore`. Usar `.env.example` como plantilla.

---

## CI3064 — Desarrollo Seguro

**Caso de estudio: PNKSecurity**

> La meta no es solamente hacer que el software funcione, sino comprender cómo desarrollarlo, probarlo y mejorarlo de forma segura.
