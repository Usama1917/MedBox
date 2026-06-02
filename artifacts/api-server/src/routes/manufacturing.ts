import { Router, IRouter } from "express";
import { db, productionBatchesTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

async function fmt(b: any) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, b.productId));
  const mfgCost = parseFloat(String(b.manufacturingCost));
  const addlCosts = parseFloat(String(b.additionalCosts));
  const paid = parseFloat(String(b.paidAmount));
  return {
    ...b,
    productNameAr: product?.nameAr ?? "",
    productNameEn: product?.nameEn ?? "",
    manufacturingCost: mfgCost,
    additionalCosts: addlCosts,
    paidAmount: paid,
    remainingDebt: (mfgCost + addlCosts) - paid,
    startDate: b.startDate?.toISOString?.() ?? b.startDate,
    completionDate: b.completionDate?.toISOString?.() ?? b.completionDate ?? null,
    createdAt: b.createdAt?.toISOString?.() ?? b.createdAt,
  };
}

router.get("/manufacturing", requireAdmin, async (_req, res): Promise<void> => {
  const batches = await db.select().from(productionBatchesTable).orderBy(productionBatchesTable.id);
  res.json(await Promise.all(batches.map(fmt)));
});

router.get("/manufacturing/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [b] = await db.select().from(productionBatchesTable).where(eq(productionBatchesTable.id, id));
  if (!b) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await fmt(b));
});

router.post("/manufacturing", requireAdmin, async (req, res): Promise<void> => {
  const { productId, rawMaterial, quantityPlanned, factoryName, manufacturingCost, additionalCosts, paidAmount, startDate, notes } = req.body;
  const count = await db.select().from(productionBatchesTable);
  const batchNumber = `BATCH-${String(count.length + 1).padStart(4, "0")}`;
  const [b] = await db.insert(productionBatchesTable).values({
    batchNumber, productId, rawMaterial: rawMaterial ?? null,
    quantityPlanned: parseInt(String(quantityPlanned), 10), quantityProduced: 0,
    factoryName, manufacturingCost: String(manufacturingCost ?? 0),
    additionalCosts: String(additionalCosts ?? 0), paidAmount: String(paidAmount ?? 0),
    status: "planned", startDate: startDate ? new Date(startDate) : new Date(),
    notes: notes ?? null,
  }).returning();
  res.status(201).json(await fmt(b));
});

router.patch("/manufacturing/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  if (req.body.quantityProduced !== undefined) updates.quantityProduced = parseInt(String(req.body.quantityProduced), 10);
  if (req.body.paidAmount !== undefined) updates.paidAmount = String(req.body.paidAmount);
  if (req.body.additionalCosts !== undefined) updates.additionalCosts = String(req.body.additionalCosts);
  if (req.body.status !== undefined) updates.status = req.body.status;
  if (req.body.completionDate !== undefined) updates.completionDate = req.body.completionDate ? new Date(req.body.completionDate) : null;
  if (req.body.notes !== undefined) updates.notes = req.body.notes;
  const [b] = await db.update(productionBatchesTable).set(updates).where(eq(productionBatchesTable.id, id)).returning();
  if (!b) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await fmt(b));
});

export default router;
