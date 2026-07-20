import { and, eq } from "drizzle-orm";
import { db, schema } from "./db";
import { extractPayerName, getPaymentStatus } from "./mypay";

type Order = typeof schema.orders.$inferSelect;

const TRANSACTION_STATUS = ["confirmed", "pending", "rejected", "reversed"] as const;

function mapStatus(remote: Record<string, any>) {
  if (remote.status !== "complete") return null;

  const state = String(remote.transaction_status ?? "");
  return TRANSACTION_STATUS.find((s) => s === state) ?? null;
}

export async function settleOrder(sessionId: string): Promise<Order | null> {
  const [order] = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.sessionId, sessionId))
    .limit(1);

  if (!order || order.status !== "pending") return order ?? null;

  let remote: Record<string, any>;
  try {
    remote = await getPaymentStatus(sessionId);
  } catch (err) {
    console.warn("[mypayindia] status lookup failed", sessionId, err);
    return order;
  }

  const status = mapStatus(remote);
  if (!status || status === "pending") return order;

  if (status === "confirmed" && Number(remote.amount) !== order.total) {
    console.warn("[mypayindia] amount mismatch", {
      sessionId,
      expected: order.total,
      got: remote.amount,
    });
    return order;
  }

  const username = status === "confirmed" ? extractPayerName(remote) : null;

  const [updated] = await db
    .update(schema.orders)
    .set({
      status,
      paidAt: status === "confirmed" ? new Date() : null,
      ...(username ? { username } : {}),
    })
    .where(and(eq(schema.orders.id, order.id), eq(schema.orders.status, "pending")))
    .returning();

  return updated ?? order;
}
