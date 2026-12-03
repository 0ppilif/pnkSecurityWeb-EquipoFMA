import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db';
import { verificarToken, autorizarRoles } from '../middlewares/auth';
import { loginSchema, registroSchema } from '../schemas/seguridad.schemas';

const router = Router();

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const { email, password } = parsed.data;

    const { rows } = await pool.query(
      'SELECT id, nombre, email, password_hash, rol FROM usuarios WHERE email = $1',
      [email]
    );
    const user = rows[0];

    // Comparación constante para evitar timing attacks
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!user || !valid) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    const expiresIn = (process.env.JWT_EXPIRES_IN || '8h') as import('jsonwebtoken').SignOptions['expiresIn'];
    const token = jwt.sign(
      { id: user.id, email: user.email, rol: user.rol },
      process.env.JWT_SECRET as string,
      { expiresIn }
    );

    res.json({ token, rol: user.rol, nombre: user.nombre });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/registro',
  verificarToken,
  autorizarRoles('admin'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = registroSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.flatten() });
        return;
      }
      const { nombre, email, password, rol } = parsed.data;

      const password_hash = await bcrypt.hash(password, 12);

      const { rows } = await pool.query(
        `INSERT INTO usuarios (nombre, email, password_hash, rol)
         VALUES ($1, $2, $3, $4)
         RETURNING id, nombre, email, rol, creado_en`,
        [nombre, email, password_hash, rol]
      );

      res.status(201).json(rows[0]);
    } catch (err: unknown) {
      if ((err as { code?: string }).code === '23505') {
        res.status(409).json({ error: 'El email ya está registrado' });
        return;
      }
      next(err);
    }
  }
);

export default router;
