-- 01_schema.sql
-- PNKSecurity — Esquema PostgreSQL (Unidad 3)
-- Mejoras respecto a la versión PHP/MySQL:
--   - Contraseñas hasheadas (bcrypt), nunca en texto plano
--   - Roles con CHECK constraint (no campo libre)
--   - FK con integridad referencial
--   - UNIQUE en email

CREATE DATABASE pnksecurity
  ENCODING 'UTF8'
  LC_COLLATE 'es_CL.UTF-8'
  LC_CTYPE 'es_CL.UTF-8'
  TEMPLATE template0;

\c pnksecurity;

CREATE TABLE usuarios (
  id           SERIAL PRIMARY KEY,
  nombre       VARCHAR(200) NOT NULL,
  email        VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol          VARCHAR(20)  NOT NULL CHECK (rol IN ('admin', 'analista', 'auditor')),
  creado_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE incidentes (
  id            SERIAL PRIMARY KEY,
  titulo        VARCHAR(200) NOT NULL,
  descripcion   TEXT         NOT NULL,
  severidad     VARCHAR(10)  NOT NULL CHECK (severidad IN ('baja', 'media', 'alta', 'critica')),
  estado        VARCHAR(15)  NOT NULL CHECK (estado IN ('abierto', 'en_revision', 'cerrado')) DEFAULT 'abierto',
  reportado_por INTEGER      NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  creado_en     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
