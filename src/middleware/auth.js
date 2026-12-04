import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const token = req.cookies?.cdn_token;
  if (!token) return res.status(401).json({ error: "Inicia sesión para continuar." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch {
    res.clearCookie("cdn_token");
    return res.status(401).json({ error: "Tu sesión venció. Inicia sesión otra vez." });
  }
}
