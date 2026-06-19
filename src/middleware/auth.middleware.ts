import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../services/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Autenticação necessária." });
  }
  try {
    const { userId } = verifyToken(auth.slice(7));
    req.userId = userId;
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
}
