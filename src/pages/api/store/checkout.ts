import type { APIRoute } from "astro";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "../../../lib/db";
import { createPaymentSession } from "../../../lib/mypay";

export const prerender = false;

const MAX_QUANTITY = 10;

export const POST: APIRoute = async ({ request, url, site }) => {
  let body: Record<string, any>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  const items: { slug: string; quantity: number }[] = [];
  for (const raw of Array.isArray(body.items) ? body.items : []) {
    const slug = String(raw?.slug ?? "");
    const quantity = Number(raw?.quantity ?? 1);
    if (!slug) continue;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return Response.json({ error: `bad quantity for ${slug}` }, { status: 400 });
    }
    items.push({ slug, quantity });
  }

  if (items.length === 0) {
    return Response.json({ error: "cart is empty" }, { status: 400 });
  }

  const found = await db
    .select()
    .from(schema.products)
    .where(
      and(
        eq(schema.products.active, 1),
        inArray(
          schema.products.slug,
          items.map((i) => i.slug),
        ),
      ),
    );

  const bySlug = new Map(found.map((p) => [p.slug, p]));
  const missing = items.filter((i) => !bySlug.has(i.slug));
  if (missing.length > 0) {
    return Response.json(
      { error: `unknown product: ${missing[0].slug}` },
      { status: 404 },
    );
  }

  const total = items.reduce(
    (sum, i) => sum + bySlug.get(i.slug)!.price * i.quantity,
    0,
  );

  const order = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.orders)
      .values({ total })
      .returning();

    await tx.insert(schema.orderItems).values(
      items.map((i) => ({
        orderId: created.id,
        productId: bySlug.get(i.slug)!.id,
        quantity: i.quantity,
        unitprice: bySlug.get(i.slug)!.price,
      })),
    );

    return created;
  });

  const session = await createPaymentSession({
    amount: total,
    order_id: order.id,
    return_url: new URL("/shop/return", site ?? url.origin).toString(),
  });

  const sessionId = session.session_id ?? session.id;
  if (sessionId) {
    await db
      .update(schema.orders)
      .set({ sessionId: String(sessionId) })
      .where(eq(schema.orders.id, order.id));
  }

  return Response.json({
    orderId: order.id,
    total,
    checkoutUrl: session.checkout_url,
  });
};
