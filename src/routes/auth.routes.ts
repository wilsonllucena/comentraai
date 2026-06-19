import { Router } from "express";
import { registerUser, loginUser, getUserById } from "../services/auth.service.js";
import { authenticate } from "../middleware/auth.middleware.js";

export const authRoutes = Router();

authRoutes.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body as { name: string; email: string; password: string };
    if (!name?.trim()) return res.status(400).json({ error: "Nome é obrigatório." });
    if (!email?.trim()) return res.status(400).json({ error: "E-mail é obrigatório." });
    if (!password || password.length < 6) return res.status(400).json({ error: "Senha deve ter ao menos 6 caracteres." });

    const result = await registerUser(name.trim(), email.trim().toLowerCase(), password);
    return res.status(201).json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao criar conta.";
    return res.status(400).json({ error: message });
  }
});

authRoutes.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    if (!email?.trim() || !password) return res.status(400).json({ error: "E-mail e senha são obrigatórios." });

    const result = await loginUser(email.trim().toLowerCase(), password);
    return res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao fazer login.";
    return res.status(401).json({ error: message });
  }
});

authRoutes.get("/me", authenticate, async (req, res) => {
  try {
    const user = await getUserById(req.userId!);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado." });
    return res.json({ user });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao buscar usuário.";
    return res.status(500).json({ error: message });
  }
});
