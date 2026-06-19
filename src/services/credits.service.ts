import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";
import { db } from "../db/index.js";
import { users, creditTransactions } from "../db/schema.js";
import { createPixCharge } from "./abacatepay.js";

export const CREDIT_PACKAGES = {
  starter:  { id: "starter",  name: "Starter",  credits: 10,  priceCents: 990,  label: "R$ 9,90" },
  pro:      { id: "pro",      name: "Pro",       credits: 50,  priceCents: 3990, label: "R$ 39,90" },
  business: { id: "business", name: "Business",  credits: 100, priceCents: 6990, label: "R$ 69,90" },
} as const;

export type PackageId = keyof typeof CREDIT_PACKAGES;


export async function purchaseCredits(
  userId: number,
  packageId: PackageId,
  customerName: string,
  customerEmail: string
) {
  const pkg = CREDIT_PACKAGES[packageId];
  if (!pkg) throw new Error("Pacote inválido.");

  const chargeId = randomUUID();
  const charge = await createPixCharge(chargeId, pkg.priceCents, customerName, customerEmail);

  await db.insert(creditTransactions).values({
    userId,
    packageId,
    credits: pkg.credits,
    amountCents: pkg.priceCents,
    status: "pending",
    chargeId: charge.id,
    pixCode: charge.pixCode,
    expiresAt: charge.expiresAt,
  });

  return {
    chargeId: charge.id,
    pixCode: charge.pixCode,
    package: pkg,
    expiresAt: charge.expiresAt,
  };
}

export async function getChargeStatus(chargeId: string, userId: number) {
  const [tx] = await db
    .select()
    .from(creditTransactions)
    .where(and(eq(creditTransactions.chargeId, chargeId), eq(creditTransactions.userId, userId)));

  if (!tx) throw new Error("Cobrança não encontrada.");

  const [user] = await db
    .select({ credits: users.credits })
    .from(users)
    .where(eq(users.id, userId));

  return { status: tx.status, credits: user?.credits ?? 0 };
}

export async function confirmPayment(chargeId: string) {
  const [tx] = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.chargeId, chargeId));

  if (!tx) throw new Error("Cobrança não encontrada.");
  if (tx.status === "paid") throw new Error("Cobrança já foi paga.");
  if (tx.status === "expired") throw new Error("Cobrança expirada.");

  await db
    .update(creditTransactions)
    .set({ status: "paid", paidAt: new Date() })
    .where(eq(creditTransactions.chargeId, chargeId));

  const [user] = await db.select({ credits: users.credits }).from(users).where(eq(users.id, tx.userId));
  const newCredits = (user?.credits ?? 0) + tx.credits;
  await db.update(users).set({ credits: newCredits }).where(eq(users.id, tx.userId));

  return { credits: newCredits };
}

export async function deductCredits(userId: number, amount: number): Promise<number> {
  const [user] = await db.select({ credits: users.credits }).from(users).where(eq(users.id, userId));
  if (!user) throw new Error("Usuário não encontrado.");
  if (user.credits < amount) throw new Error("Créditos insuficientes.");

  const newCredits = user.credits - amount;
  await db.update(users).set({ credits: newCredits }).where(eq(users.id, userId));
  return newCredits;
}
