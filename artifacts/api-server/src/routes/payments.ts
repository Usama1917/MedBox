import { Router, IRouter } from "express";
import { db, paymentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmt(p: any) {
  return { ...p, amount: parseFloat(String(p.amount)), date: p.date?.toISOString?.() ?? p.date, createdAt: p.createdAt?.toISOString?.() ?? p.createdAt };
}

router.get("/payments", requireAdmin, async (_req, res): Promise<void> => {
  const payments = await db.select().from(paymentsTable).orderBy(paymentsTable.id);
  res.json(payments.map(fmt));
});

router.post("/payments", requireAdmin, async (req, res): Promise<void> => {
  const { direction, amount, source, relatedOrderId, date, notes } = req.body;
  const [p] = await db.insert(paymentsTable).values({ direction: direction ?? "incoming", amount: String(amount ?? 0), source, relatedOrderId: relatedOrderId ?? null, date: date ? new Date(date) : new Date(), notes: notes ?? null }).returning();
  res.status(201).json(fmt(p));
});

router.patch("/payments/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  if (req.body.amount !== undefined) updates.amount = String(req.body.amount);
  if (req.body.source) updates.source = req.body.source;
  if (req.body.notes !== undefined) updates.notes = req.body.notes;
  const [p] = await db.update(paymentsTable).set(updates).where(eq(paymentsTable.id, id)).returning();
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(p));
});

router.delete("/payments/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(paymentsTable).where(eq(paymentsTable.id, id));
  res.sendStatus(204);
});

export default router;
