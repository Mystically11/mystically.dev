import { MYPAYINDIA_API_BASE, MYPAYINDIA_SECRET_KEY } from "astro:env/server";

const API_BASE = MYPAYINDIA_API_BASE;

async function request(path: string, init?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${MYPAYINDIA_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`MyPayIndia ${path} failed: ${res.status} ${await res.text()}`);
  }

  const body = await res.json();
  return (body?.data ?? body) as Record<string, any>;
}

export function createPaymentSession(input: {
  amount: number;
  return_url: string;
  order_id?: string;
}) {
  return request("/api/v2/pay/create", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getPaymentStatus(sessionId: string) {
  return request(`/api/v2/pay/status?session_id=${encodeURIComponent(sessionId)}`);
}

export function extractPayerName(payload: Record<string, any>): string | null {
  const raw = payload.sender_username;
  if (typeof raw !== "string") return null;

  const name = raw.trim().replace(/\s+/g, " ").slice(0, 24);
  return name.length >= 2 ? name : null;
}
