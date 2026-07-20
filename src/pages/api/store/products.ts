import type { APIRoute } from "astro";
import { eq, asc } from "drizzle-orm";
import { db, schema } from "../../../lib/db";

export const prerender = false;

export const GET: APIRoute = async () => {
  const rows = await db
    .select({
      slug: schema.products.slug,
      name: schema.products.name,
      description: schema.products.description,
      price: schema.products.price,
      shape: schema.products.shape,
    })
    .from(schema.products)
    .where(eq(schema.products.active, 1))
    .orderBy(asc(schema.products.sortOrder), asc(schema.products.name));

  return Response.json(rows);
};
