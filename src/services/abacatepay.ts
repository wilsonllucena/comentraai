// AbacatePay integration — mocked for development.
// To go live: set ABACATEPAY_API_KEY in .env and replace createPixCharge with the real API call.

export interface AbacateCharge {
  id: string;
  pixCode: string;
  status: "PENDING" | "PAID" | "EXPIRED";
  amountCents: number;
  expiresAt: Date;
}

export async function createPixCharge(
  chargeId: string,
  amountCents: number,
  customerName: string,
  customerEmail: string
): Promise<AbacateCharge> {
  const apiKey = process.env.ABACATEPAY_API_KEY;

  if (apiKey && apiKey !== "mock" && !apiKey.startsWith("your_")) {
    return createRealCharge(apiKey, chargeId, amountCents, customerName, customerEmail);
  }

  return createMockCharge(chargeId, amountCents);
}

async function createMockCharge(chargeId: string, amountCents: number): Promise<AbacateCharge> {
  const amount = (amountCents / 100).toFixed(2);
  const shortId = chargeId.replace(/-/g, "").substring(0, 25).padEnd(25, "0");
  const pixCode = `00020126580014BR.GOV.BCB.PIX0136${shortId}520400005303986` +
    `5406${amount.replace(".", "")}5802BR5916VIDEO ANALISE6009SAO PAULO` +
    `62290525${shortId}6304ABCD`;

  return {
    id: chargeId,
    pixCode,
    status: "PENDING",
    amountCents,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  };
}

async function createRealCharge(
  apiKey: string,
  chargeId: string,
  amountCents: number,
  customerName: string,
  customerEmail: string
): Promise<AbacateCharge> {
  const res = await fetch("https://api.abacatepay.com/v1/billing/create", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      frequency: "ONE_TIME",
      methods: ["PIX"],
      products: [{ externalId: chargeId, name: "Créditos Video Analise", quantity: 1, price: amountCents }],
      customer: { name: customerName, email: customerEmail },
      returnUrl: process.env.BASE_URL ?? "http://localhost:3000",
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`AbacatePay error: ${err}`);
  }

  const data = await res.json() as { data: { id: string; pixCode: string; expiresAt: string } };
  return {
    id: data.data.id,
    pixCode: data.data.pixCode,
    status: "PENDING",
    amountCents,
    expiresAt: new Date(data.data.expiresAt),
  };
}
