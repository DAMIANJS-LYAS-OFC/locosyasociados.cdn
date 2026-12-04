import { Router } from "express";
import crypto from "node:crypto";
import { requireAuth } from "../middleware/auth.js";
import { pool } from "../services/database.js";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, key_prefix, last_used_at, created_at
       FROM api_keys
       WHERE user_id = $1 AND revoked_at IS NULL
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json({ keys: result.rows });
  } catch (error) {
    next(error);
  }
});

// The full key is returned only once, at creation time.
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const name = String(req.body?.name || "Mi proyecto").trim().slice(0, 60);
    if (!name) return res.status(400).json({ error: "Escribe un nombre para la key." });

    const plainKey = `lyac_${crypto.randomBytes(32).toString("base64url")}`;
    const keyHash = crypto.createHash("sha256").update(plainKey).digest("hex");
    const prefix = plainKey.slice(0, 13);

    const result = await pool.query(
      `INSERT INTO api_keys (user_id, name, key_prefix, key_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, key_prefix, created_at`,
      [req.user.id, name, prefix, keyHash]
    );
    res.status(201).json({
      message: "API Key creada. Cópiala ahora: no volverá a mostrarse completa.",
      key: plainKey,
      apiKey: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE api_keys SET revoked_at = NOW()
       WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL
       RETURNING id`,
      [req.params.id, req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "API Key no encontrada." });
    res.json({ message: "API Key revocada. Ya no puede utilizarse." });
  } catch (error) {
    next(error);
  }
});

export default router;
