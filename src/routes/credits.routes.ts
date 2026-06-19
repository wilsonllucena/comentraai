import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getUserById } from "../services/auth.service.js";
import {
  purchaseCredits,
  getChargeStatus,
  confirmPayment,
  CREDIT_PACKAGES,
  type PackageId,
} from "../services/credits.service.js";

export const creditsRoutes = Router();

creditsRoutes.get("/packages", (_req, res) => {
  res.json({ packages: Object.values(CREDIT_PACKAGES) });
});

creditsRoutes.post("/purchase", authenticate, async (req, res) => {
  try {
    const { packageId } = req.body as { packageId: string };
    if (!packageId || !(packageId in CREDIT_PACKAGES)) {
      return res.status(400).json({ error: "Pacote inválido." });
    }

    const user = await getUserById(req.userId!);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado." });

    const result = await purchaseCredits(req.userId!, packageId as PackageId, user.name, user.email);
    return res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao criar cobrança.";
    return res.status(500).json({ error: message });
  }
});

creditsRoutes.get("/status/:chargeId", authenticate, async (req, res) => {
  try {
    const result = await getChargeStatus(req.params.chargeId, req.userId!);
    return res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao verificar status.";
    return res.status(404).json({ error: message });
  }
});

// Dev-only: simulate PIX payment approval
if (process.env.NODE_ENV !== "production") {
  creditsRoutes.post("/dev/confirm/:chargeId", authenticate, async (req, res) => {
    try {
      const result = await confirmPayment(req.params.chargeId);
      return res.json(result);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erro ao confirmar pagamento.";
      return res.status(400).json({ error: message });
    }
  });
}

// AbacatePay webhook (production)
creditsRoutes.post("/webhook/abacatepay", async (req, res) => {
  try {
    const { event, data } = req.body as { event: string; data: { id: string } };
    if (event === "billing.paid") {
      await confirmPayment(data.id);
    }
    return res.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro no webhook.";
    return res.status(400).json({ error: message });
  }
});
