import { Router, IRouter } from "express";
import { db, customersTable, ordersTable } from "@workspace/db";
import { eq, like } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router: IRouter = Router();

async function enrichCustomer(c: any) {
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.customerId, c.id));
  const delivered = orders.filter(o => o.status === "delivered");
  const returned = orders.filter(o => o.status === "returned");
  const totalAmountPaid = delivered.reduce((sum, o) => sum + parseFloat(String(o.sellingPrice)) * o.quantity, 0);
  return {
    ...c,
    totalOrders: orders.length,
    totalAmountPaid,
    returnedOrders: returned.length,
    createdAt: c.createdAt?.toISOString?.() ?? c.createdAt,
  };
}

router.get("/customers", requireAuth, async (req, res): Promise<void> => {
  const { phone } = req.query as { phone?: string };
  let customers = await db.select().from(customersTable).orderBy(customersTable.id);
  if (phone) {
    customers = customers.filter(c => c.phone1.includes(phone) || c.phone2?.includes(phone));
  }
  const enriched = await Promise.all(customers.map(enrichCustomer));
  res.json(enriched);
});

router.get("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [c] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichCustomer(c));
});

router.post("/customers", requireAuth, async (req, res): Promise<void> => {
  const { name, phone1, phone2, province, address } = req.body;
  if (!name || !phone1 || !province) {
    res.status(400).json({ error: "name, phone1, and province are required" }); return;
  }
  const [c] = await db.insert(customersTable).values({ name, phone1, phone2: phone2 ?? null, province, address: address ?? null }).returning();
  res.status(201).json(await enrichCustomer(c));
});

router.patch("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  for (const f of ["name", "phone1", "phone2", "province", "address"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [c] = await db.update(customersTable).set(updates).where(eq(customersTable.id, id)).returning();
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichCustomer(c));
});

export default router;
