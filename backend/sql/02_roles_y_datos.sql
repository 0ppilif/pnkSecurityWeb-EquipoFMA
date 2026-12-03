-- 02_roles_y_datos.sql
-- Ejecutar conectado a la base pnksecurity como superusuario
-- psql -U postgres -d pnksecurity -f 02_roles_y_datos.sql

\c pnksecurity;

-- ─── Rol de aplicación (mínimo privilegio) ───────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'pnk_app_user') THEN
    CREATE ROLE pnk_app_user
      NOSUPERUSER NOCREATEDB NOCREATEROLE
      LOGIN PASSWORD 'PnkApp2024!Secure';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE pnksecurity TO pnk_app_user;
GRANT USAGE   ON SCHEMA public         TO pnk_app_user;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE usuarios   TO pnk_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE incidentes TO pnk_app_user;

GRANT USAGE, SELECT ON SEQUENCE usuarios_id_seq   TO pnk_app_user;
GRANT USAGE, SELECT ON SEQUENCE incidentes_id_seq TO pnk_app_user;

-- ─── Usuarios semilla ─────────────────────────────────────────────────────────
-- Contraseñas hasheadas con bcrypt factor 12 (nunca texto plano)
-- admin@pnksecurity.cl     → Admin@PNK2024!
-- analista@pnksecurity.cl  → Analista@PNK2024!
-- auditor@pnksecurity.cl   → Auditor@PNK2024!

INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES
  ('Administrador',
   'admin@pnksecurity.cl',
   '$2b$12$zd5Wav3vjzsH2CozGwMeaeoRjcNvOxJ5Tnm8WJtuUo/Yc8/UvKQGa',
   'admin'),
  ('Analista Seguridad',
   'analista@pnksecurity.cl',
   '$2b$12$9i4cpOk9cLoTEBKkvPGybuqyzimy0xDKvZ84HXSV4vuRfnlhxOQ5m',
   'analista'),
  ('Auditor Sistemas',
   'auditor@pnksecurity.cl',
   '$2b$12$3V3sZfY53/pus4Ko0yywzeH/04UQLhmdGubFj5nfJHrVoqjPT8NPm',
   'auditor')
ON CONFLICT (email) DO NOTHING;

-- ─── Incidentes semilla ───────────────────────────────────────────────────────
INSERT INTO incidentes (titulo, descripcion, severidad, estado, reportado_por) VALUES
  ('SQL Injection en login PHP',
   'El formulario de login concatenaba directamente los parámetros POST en la consulta SQL sin sanitización, permitiendo bypass de autenticación.',
   'critica', 'cerrado',
   (SELECT id FROM usuarios WHERE email = 'admin@pnksecurity.cl')),
  ('Contraseñas en texto plano',
   'La tabla usuarios de MySQL almacenaba contraseñas sin hash (ej: admin01). Cualquier acceso a la BD exponía credenciales.',
   'critica', 'cerrado',
   (SELECT id FROM usuarios WHERE email = 'analista@pnksecurity.cl')),
  ('Credenciales hardcodeadas en setup.php',
   'El archivo setup.php contenía usuario root sin contraseña para la conexión a MySQL, expuesto en el repositorio.',
   'alta', 'cerrado',
   (SELECT id FROM usuarios WHERE email = 'analista@pnksecurity.cl')),
  ('Sin headers de seguridad HTTP',
   'La aplicación PHP no enviaba headers como X-Frame-Options, CSP ni HSTS, facilitando ataques de clickjacking y XSS.',
   'media', 'en_revision',
   (SELECT id FROM usuarios WHERE email = 'auditor@pnksecurity.cl')),
  ('XSS reflejado en comentarios',
   'El campo comentario se renderizaba sin escapar con echo directo, permitiendo inyección de scripts en la vista de restaurante.',
   'alta', 'abierto',
   (SELECT id FROM usuarios WHERE email = 'analista@pnksecurity.cl'));
