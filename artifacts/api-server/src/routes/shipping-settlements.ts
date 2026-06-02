import { Router, IRouter } from "express";
import { db, shippingSettlementsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmt(s: any) {
  return {
    ...s,
    transferredAmount: parseFloat(String(s.transferredAmount)),
    expectedAmount: parseFloat(String(s.expectedAmount)),
    createdAt: s.createdAt?.toISOString?.() ?? s.createdAt,
  };
}

router.get("/shipping-settlements", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db.select().from(shippingSettlementsTable).orderBy(shippingSettlementsTable.id);
  res.json(rows.map(fmt));
});

router.post("/shipping-settlements", requireAdmin, async (req, res): Promise<void> => {
  const { shippingCompanyName, settlementDate, transferredAmount, expectedAmount, paymentMethod, bank, orderIds, notes } = req.body;
  const [row] = await db.insert(shippingSettlementsTable).values({
    shippingCompanyName,
    settlementDate,
    transferredAmount: String(transferredAmount ?? 0),
    expectedAmount: String(expectedAmount ?? 0),
    paymentMethod: paymentMethod ?? null,
    bank: bank ?? null,
    orderIds: orderIds ?? null,
    notes: notes ?? null,
  }).returning();
  res.status(201).json(fmt(row));
});

router.patch("/shipping-settlements/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  for (const f of ["shippingCompanyName", "settlementDate", "paymentMethod", "bank", "orderIds", "notes"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  if (req.body.transferredAmount !== undefined) updates.transferredAmount = String(req.body.transferredAmount);
  if (req.body.expectedAmount !== undefined) updates.expectedAmount = String(req.body.expectedAmount);
  const [row] = await db.update(shippingSettlementsTable).set(updates).where(eq(shippingSettlementsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(row));
});

router.delete("/shipping-settlements/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(shippingSettlementsTable).where(eq(shippingSettlementsTable.id, id));
  res.sendStatus(204);
});

export default router;
