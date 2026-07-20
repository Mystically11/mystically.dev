import type { APIRoute } from "astro";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db, schema } from "../../../lib/db";

export const prerender = false;

export const GET: APIRoute = async () => {
  const rows = await db
    .select({
      username: schema.orders.username,
      total: sql<number>`sum(${schema.orders.total})::int`.as("total"),
      orders: sql<number>`count(*)::int`.as("orders"),
      lastPaidAt: sql<string>`max(${schema.orders.paidAt})`.as("last_paid_at"),
    })
    .from(schema.orders)
    .where(
      and(
        eq(schema.orders.status, "confirmed"),
        isNotNull(schema.orders.username),
      ),
    )
    .groupBy(schema.orders.username)
    .orderBy(desc(sql`total`))
    .limit(20);

  return Response.json(rows);
};
