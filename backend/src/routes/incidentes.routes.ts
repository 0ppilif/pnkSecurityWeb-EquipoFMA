import { Router, Request, Response, NextFunction } from 'express';
import { pool } from '../config/db';
import { verificarToken, autorizarRoles } from '../middlewares/auth';
import {
  crearIncidenteSchema,
  patchEstadoSchema,
  idParamSchema,
} from '../schemas/seguridad.schemas';

const router = Router();

// GET /api/incidentes — cualquier usuario autenticado
router.get('/', verificarToken, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await pool.query(
      `SELECT i.id, i.titulo, i.descripcion, i.severidad, i.estado, i.creado_en,
              u.nombre AS reportado_por
       FROM incidentes i
       JOIN usuarios u ON u.id = i.reportado_por
       ORDER BY i.creado_en DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/incidentes — admin o analista
router.post(
  '/',
  verificarToken,
  autorizarRoles('admin', 'analista'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = crearIncidenteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.flatten() });
        return;
      }
      const { titulo, descripcion, severidad } = parsed.data;
      const reportado_por = req.usuario!.id;

      const { rows } = await pool.query(
        `INSERT INTO incidentes (titulo, descripcion, severidad, reportado_por)
         VALUES ($1, $2, $3, $4)
         RETURNING id, titulo, descripcion, severidad, estado, creado_en`,
        [titulo, descripcion, severidad, reportado_por]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/incidentes/:id/estado — admin o analista
router.patch(
  '/:id/estado',
  verificarToken,
  autorizarRoles('admin', 'analista'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const paramParsed = idParamSchema.safeParse(req.params);
      if (!paramParsed.success) {
        res.status(400).json({ error: paramParsed.error.flatten() });
        return;
      }
      const bodyParsed = patchEstadoSchema.safeParse(req.body);
      if (!bodyParsed.success) {
        res.status(400).json({ error: bodyParsed.error.flatten() });
        return;
      }

      const { rows } = await pool.query(
        `UPDATE incidentes SET estado = $1 WHERE id = $2
         RETURNING id, titulo, estado`,
        [bodyParsed.data.estado, paramParsed.data.id]
      );
      if (rows.length === 0) {
        res.status(404).json({ error: 'Incidente no encontrado' });
        return;
      }
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/incidentes/:id — exclusivo admin
router.delete(
  '/:id',
  verificarToken,
  autorizarRoles('admin'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const paramParsed = idParamSchema.safeParse(req.params);
      if (!paramParsed.success) {
        res.status(400).json({ error: paramParsed.error.flatten() });
        return;
      }

      const { rowCount } = await pool.query(
        'DELETE FROM incidentes WHERE id = $1',
        [paramParsed.data.id]
      );
      if (rowCount === 0) {
        res.status(404).json({ error: 'Incidente no encontrado' });
        return;
      }
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

export default router;
