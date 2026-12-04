import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { pool } from "../services/database.js";

const router = Router();

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, username, email, display_name, avatar_url, bio, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Cuenta no encontrada." });
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const displayName = String(req.body?.display_name || "").trim();
    const bio = String(req.body?.bio || "").trim();

    if (!displayName || displayName.length > 60) {
      return res.status(400).json({ error: "El nombre visible debe tener entre 1 y 60 caracteres." });
    }
    if (bio.length > 240) {
      return res.status(400).json({ error: "La descripción no puede superar 240 caracteres." });
    }

    const result = await pool.query(
      `UPDATE users SET display_name = $1, bio = $2
       WHERE id = $3
       RETURNING id, username, email, display_name, avatar_url, bio, created_at`,
      [displayName, bio, req.user.id]
    );
    res.json({ message: "Perfil actualizado.", user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
