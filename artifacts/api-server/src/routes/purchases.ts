import { Router, IRouter } from "express";
import { db, purchasesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmt(p: any) {
  const totalCost = parseFloat(String(p.totalCost));
  const paidAmount = parseFloat(String(p.paidAmount));
  return { ...p, totalCost, paidAmount, remainingAmount: totalCost - paidAmount, purchaseDate: p.purchaseDate?.toISOString?.() ?? p.purchaseDate, createdAt: p.createdAt?.toISOString?.() ?? p.createdAt };
}

router.get("/purchases", requireAdmin, async (_req, res): Promise<void> => {
  const purchases = await db.select().from(purchasesTable).orderBy(purchasesTable.id);
  res.json(purchases.map(fmt));
});

router.get("/purchases/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [p] = await db.select().from(purchasesTable).where(eq(purchasesTable.id, id));
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(p));
});

router.post("/purchases", requireAdmin, async (req, res): Promise<void> => {
  const { supplierName, purchaseType, items, totalCost, paidAmount, paymentMethod, purchaseDate, notes, addToInventory, productId } = req.body;
  const [p] = await db.insert(purchasesTable).values({
    supplierName, purchaseType: purchaseType ?? "ready_made",
    items: items ?? null, totalCost: String(totalCost ?? 0), paidAmount: String(paidAmount ?? 0),
    paymentMethod: paymentMethod ?? "cash", purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
    notes: notes ?? null, addToInventory: addToInventory ?? false, productId: productId ?? null,
  }).returning();
  res.status(201).json(fmt(p));
});

router.patch("/purchases/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  if (req.body.supplierName) updates.supplierName = req.body.supplierName;
  if (req.body.paidAmount !== undefined) updates.paidAmount = String(req.body.paidAmount);
  if (req.body.notes !== undefined) updates.notes = req.body.notes;
  const [p] = await db.update(purchasesTable).set(updates).where(eq(purchasesTable.id, id)).returning();
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(p));
});

export default router;
