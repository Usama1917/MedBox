import { Router, IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

router.get("/settings", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db.select().from(settingsTable);
  if (rows.length === 0) {
    const [s] = await db.insert(settingsTable).values({}).returning();
    res.json(s); return;
  }
  res.json(rows[0]);
});

router.patch("/settings", requireAdmin, async (req, res): Promise<void> => {
  let rows = await db.select().from(settingsTable);
  if (rows.length === 0) await db.insert(settingsTable).values({});
  rows = await db.select().from(settingsTable);
  const updates: any = {};
  for (const f of ["companyNameAr", "companyNameEn", "defaultLanguage", "expenseCategories", "paymentMethods"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [s] = await db.update(settingsTable).set(updates).where(eq(settingsTable.id, rows[0].id)).returning();
  res.json(s);
});

export default router;
