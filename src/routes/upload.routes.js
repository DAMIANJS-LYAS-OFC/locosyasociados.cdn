import { Router } from "express";
import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";
import { requireUploadAuth } from "../middleware/api-key.js";
import { requireAuth } from "../middleware/auth.js";
import { pool } from "../services/database.js";

const router = Router();
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const allowedTypes = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "video/mp4", "video/webm"
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDir),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 25) * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new Error("Tipo de archivo no permitido."));
    }
    callback(null, true);
  }
});

router.post("/", requireUploadAuth, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Selecciona un archivo." });

    const result = await pool.query(
      `INSERT INTO uploads (user_id, original_name, stored_name, mime_type, size_bytes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, original_name, mime_type, size_bytes, created_at`,
      [req.user.id, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size]
    );

    const baseUrl = process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
    res.status(201).json({
      message: "Archivo subido.",
      file: {
        ...result.rows[0],
        url: `${baseUrl}/uploads/${encodeURIComponent(req.file.filename)}`
      }
    });
  } catch (error) {
    if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
    next(error);
  }
});

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, original_name, stored_name, mime_type, size_bytes, created_at
       FROM uploads WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [req.user.id]
    );
    const baseUrl = process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
    res.json({
      files: result.rows.map(file => ({
        ...file,
        url: `${baseUrl}/uploads/${encodeURIComponent(file.stored_name)}`
      }))
    });
  } catch (error) {
    next(error);
  }
});

export default router;
