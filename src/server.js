import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { testDatabase, initializeDatabase } from "./services/database.js";
import authRoutes from "./routes/auth.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import apiKeyRoutes from "./routes/api-keys.routes.js";

const app = express();
const PORT = Number(process.env.PORT || 10000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");

fs.mkdirSync(uploadDir, { recursive: true });

app.use(helmet({
  // En la siguiente etapa configuraremos una política CSP estricta para el frontend.
  contentSecurityPolicy: false
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "LOCOS Y ASOCIADOS CDN" });
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/keys", apiKeyRoutes);

app.use("/uploads", express.static(uploadDir, {
  fallthrough: false,
  maxAge: "1h",
  setHeaders(res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
  }
}));

app.use(express.static(publicDir));

app.use((err, _req, res, _next) => {
  console.error("Error:", err.message);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "El archivo supera el tamaño permitido." });
  }
  if (err.message === "Tipo de archivo no permitido.") {
    return res.status(415).json({ error: err.message });
  }
  res.status(err.status || 500).json({
    error: err.status && err.status < 500 ? err.message : "Ocurrió un error en el servidor."
  });
});

async function start() {
  await testDatabase();
  await initializeDatabase();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LOCOS Y ASOCIADOS CDN activo en el puerto ${PORT}`);
  });
}

start().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error);
  process.exit(1);
});
