import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { runAnalysis } from "./mastra/index.js";
import type { AnalysisRequest } from "./types.js";
import { authRoutes } from "./routes/auth.routes.js";
import { creditsRoutes } from "./routes/credits.routes.js";
import { authenticate } from "./middleware/auth.middleware.js";
import { getUserById } from "./services/auth.service.js";
import { deductCredits } from "./services/credits.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

app.use("/api/auth", authRoutes);
app.use("/api/credits", creditsRoutes);

app.post("/api/analyze", authenticate, async (req, res) => {
  try {
    const userId = req.userId!;
    const body = req.body as AnalysisRequest;

    if (!body.productDescription?.trim()) {
      return res.status(400).json({ error: "Descrição do produto é obrigatória." });
    }
    if (!body.videoUrls?.length) {
      return res.status(400).json({ error: "Informe ao menos uma URL de vídeo." });
    }

    const user = await getUserById(userId);
    if (!user) return res.status(401).json({ error: "Usuário não encontrado." });

    const videoCount = body.videoUrls.length;
    const cost = videoCount;

    if (videoCount > user.credits) {
      return res.status(402).json({
        error: `Você tentou analisar ${videoCount} vídeo(s) mas tem apenas ${user.credits} crédito(s). Cada vídeo consome 1 crédito.`,
        creditsRequired: cost,
        creditsAvailable: user.credits,
      });
    }

    if (user.credits === 0) {
      return res.status(402).json({
        error: "Você não tem créditos. Adquira mais para continuar analisando.",
        creditsRequired: 1,
        creditsAvailable: 0,
      });
    }

    console.log(`[Server] Análise iniciada: ${videoCount} vídeo(s) — custo: ${cost} crédito(s)`);

    const creditsRemaining = await deductCredits(userId, cost);
    const result = await runAnalysis(body);

    return res.json({ ...result, creditsRemaining });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    console.error("[Server] Error:", message);
    return res.status(500).json({ error: message });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Vercel usa o export default; localmente chama app.listen()
if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => {
    console.log(`[Server] Video Analise rodando em http://localhost:${PORT}`);
  });
}

export default app;
