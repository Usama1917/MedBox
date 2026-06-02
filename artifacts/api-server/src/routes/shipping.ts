import { Router, IRouter } from "express";
import { db, shippingRulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmt(r: any) {
  return { ...r, actualCost: parseFloat(String(r.actualCost)), customerPrice: parseFloat(String(r.customerPrice)) };
}

router.get("/shipping-rules", requireAuth, async (_req, res): Promise<void> => {
  const rules = await db.select().from(shippingRulesTable).orderBy(shippingRulesTable.id);
  res.json(rules.map(fmt));
});

router.post("/shipping-rules", requireAdmin, async (req, res): Promise<void> => {
  const { province, provinceAr, actualCost, customerPrice } = req.body;
  const [r] = await db.insert(shippingRulesTable).values({ province, provinceAr, actualCost: String(actualCost ?? 0), customerPrice: String(customerPrice ?? 0) }).returning();
  res.status(201).json(fmt(r));
});

router.patch("/shipping-rules/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  if (req.body.actualCost !== undefined) updates.actualCost = String(req.body.actualCost);
  if (req.body.customerPrice !== undefined) updates.customerPrice = String(req.body.customerPrice);
  const [r] = await db.update(shippingRulesTable).set(updates).where(eq(shippingRulesTable.id, id)).returning();
  if (!r) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(r));
});

router.delete("/shipping-rules/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(shippingRulesTable).where(eq(shippingRulesTable.id, id));
  res.sendStatus(204);
});

export default router;
