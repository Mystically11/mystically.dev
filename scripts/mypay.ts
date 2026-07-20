import { parseArgs } from "node:util";

const API_BASE =
  process.env.MYPAYINDIA_API_BASE ?? "https://staging.mypayindia.com";

const { values } = parseArgs({
  options: {
    amount: { type: "string" },
    "order-id": { type: "string" },
    "return-url": { type: "string" },
    status: { type: "string" },
    poll: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

if (values.help) {
  console.log(`
Usage:
  node --env-file=.env scripts/mypay.ts --amount <paisa> [--order-id <id>] [--return-url <url>] [--poll]
  node --env-file=.env scripts/mypay.ts --status <session_id>

Amounts are in paisa: 100 = Rs 1.00, 10000 = Rs 100.00
`);
  process.exit(0);
}

const secretKey = process.env.MYPAYINDIA_SECRET_KEY;
if (!secretKey) {
  console.error("MYPAYINDIA_SECRET_KEY is not set");
  process.exit(1);
}

if (secretKey.startsWith("sk_live_")) {
  console.warn("\x1b[33m! using a LIVE key — this moves real money\x1b[0m");
}

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }

  if (!res.ok) {
    console.error(`\x1b[31m${res.status} ${res.statusText}\x1b[0m ${path}`);
    console.error(typeof body === "string" ? body : JSON.stringify(body, null, 2));
    process.exit(1);
  }

  return body as Record<string, any>;
}

function getStatus(sessionId: string) {
  return api(`/api/v2/pay/status?session_id=${encodeURIComponent(sessionId)}`);
}

if (values.status) {
  console.log(JSON.stringify(await getStatus(values.status), null, 2));
  process.exit(0);
}

if (!values.amount) {
  console.error("--amount is required (in paisa), or use --status <session_id>");
  process.exit(1);
}

const amount = Number(values.amount);
if (!Number.isInteger(amount) || amount <= 0) {
  console.error(`--amount must be a positive integer in paisa, got ${values.amount}`);
  process.exit(1);
}

const returnUrl = values["return-url"] ?? "https://mystically.dev/store/return";
const orderId = values["order-id"] ?? `test_${Date.now()}`;

console.log(`amount     ${amount} paisa (Rs ${(amount / 100).toFixed(2)})`);
console.log(`order_id   ${orderId}`);
console.log(`return_url ${returnUrl}`);

const session = await api("/api/v2/pay/create", {
  method: "POST",
  body: JSON.stringify({ amount, return_url: returnUrl, order_id: orderId }),
});

console.log(`\n${JSON.stringify(session, null, 2)}\n`);

const sessionId = session.session_id ?? session.id;
const checkoutUrl = session.checkout_url;

if (checkoutUrl) {
  console.log(`\x1b[36mopen this to pay:\x1b[0m ${checkoutUrl}`);
}
if (sessionId) {
  console.log(`\x1b[2mcheck later:\x1b[0m node --env-file=.env scripts/mypay.ts --status ${sessionId}`);
}

if (values.poll && sessionId) {
  console.log("\npolling for completion (ctrl-c to stop)...");
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const status = await getStatus(sessionId);
    const state = status.status ?? status.state;
    console.log(`  [${new Date().toLocaleTimeString()}] ${state ?? JSON.stringify(status)}`);
    if (state && state !== "pending" && state !== "open") {
      console.log(`\n${JSON.stringify(status, null, 2)}`);
      break;
    }
  }
}
