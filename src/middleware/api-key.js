import crypto from "node:crypto";
import { pool } from "../services/database.js";

export async function requireUploadAuth(req, res, next) {
  // A normal browser session remains supported.
  if (req.cookies?.cdn_token) {
    const { requireAuth } = await import("./auth.js");
    return requireAuth(req, res, next);
  }

  const header = String(req.get("authorization") || "");
  const match = header.match(/^Bearer (lyac_[A-Za-z0-9_-]{32,})$/);
  if (!match) {
    return res.status(401).json({
      error: "Falta una sesión o una API Key válida. Usa Authorization: Bearer TU_KEY."
    });
  }

  try {
    const key = match[1];
    const hash = crypto.createHash("sha256").update(key).digest("hex");
    const result = await pool.query(
      `UPDATE api_keys
       SET last_used_at = NOW()
       WHERE key_hash = $1 AND revoked_at IS NULL
       RETURNING user_id`,
      [hash]
    );
    if (!result.rowCount) {
      return res.status(401).json({ error: "API Key inválida o revocada." });
    }
    req.user = { id: result.rows[0].user_id, authType: "api_key" };
    next();
  } catch (error) {
    next(error);
  }
}
