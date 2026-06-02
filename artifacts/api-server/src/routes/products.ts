import { Router, IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmt(p: any) {
  return {
    ...p,
    defaultSellingPrice: parseFloat(p.defaultSellingPrice),
    defaultCost: parseFloat(p.defaultCost),
    createdAt: p.createdAt?.toISOString?.() ?? p.createdAt,
  };
}

router.get("/products", requireAuth, async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).orderBy(productsTable.id);
  res.json(products.map(fmt));
});

router.get("/products/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [p] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(p));
});

router.post("/products", requireAdmin, async (req, res): Promise<void> => {
  const { nameAr, nameEn, category, defaultSellingPrice, defaultCost, sizes, colors, sizePriceOverrides, sizeCostOverrides, isActive } = req.body;
  const [p] = await db.insert(productsTable).values({
    nameAr, nameEn, category: category ?? "scrubs",
    defaultSellingPrice: String(defaultSellingPrice ?? 0),
    defaultCost: String(defaultCost ?? 0),
    sizes: sizes ?? [],
    colors: colors ?? [],
    sizePriceOverrides: sizePriceOverrides ?? null,
    sizeCostOverrides: sizeCostOverrides ?? null,
    isActive: isActive ?? true,
  }).returning();
  res.status(201).json(fmt(p));
});

router.patch("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  const fields = ["nameAr", "nameEn", "category", "sizes", "colors", "sizePriceOverrides", "sizeCostOverrides", "isActive"];
  for (const f of fields) if (req.body[f] !== undefined) updates[f] = req.body[f];
  if (req.body.defaultSellingPrice !== undefined) updates.defaultSellingPrice = String(req.body.defaultSellingPrice);
  if (req.body.defaultCost !== undefined) updates.defaultCost = String(req.body.defaultCost);
  const [p] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(p));
});

router.delete("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.sendStatus(204);
});

export default router;
