import { Router, IRouter } from "express";
import { db, expensesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmt(e: any) {
  return { ...e, amount: parseFloat(String(e.amount)), date: e.date?.toISOString?.() ?? e.date, createdAt: e.createdAt?.toISOString?.() ?? e.createdAt };
}

router.get("/expenses", requireAdmin, async (req, res): Promise<void> => {
  const { from, to } = req.query as Record<string, string>;
  let expenses = await db.select().from(expensesTable).orderBy(expensesTable.id);
  if (from) expenses = expenses.filter(e => new Date(e.date) >= new Date(from));
  if (to) expenses = expenses.filter(e => new Date(e.date) <= new Date(to));
  res.json(expenses.map(fmt));
});

router.post("/expenses", requireAdmin, async (req, res): Promise<void> => {
  const { category, amount, date, paymentMethod, notes } = req.body;
  const [e] = await db.insert(expensesTable).values({ category, amount: String(amount ?? 0), date: date ? new Date(date) : new Date(), paymentMethod: paymentMethod ?? "cash", notes: notes ?? null }).returning();
  res.status(201).json(fmt(e));
});

router.patch("/expenses/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  if (req.body.category) updates.category = req.body.category;
  if (req.body.amount !== undefined) updates.amount = String(req.body.amount);
  if (req.body.date) updates.date = new Date(req.body.date);
  if (req.body.paymentMethod) updates.paymentMethod = req.body.paymentMethod;
  if (req.body.notes !== undefined) updates.notes = req.body.notes;
  const [e] = await db.update(expensesTable).set(updates).where(eq(expensesTable.id, id)).returning();
  if (!e) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(e));
});

router.delete("/expenses/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(expensesTable).where(eq(expensesTable.id, id));
  res.sendStatus(204);
});

export default router;
