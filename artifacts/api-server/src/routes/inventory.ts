import { Router, IRouter } from "express";
import { db, inventoryTable, inventoryMovementsTable, productsTable } from "@workspace/db";
import { eq, lte } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

async function enrichItem(item: any) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
  return {
    ...item,
    productNameAr: product?.nameAr ?? "",
    productNameEn: product?.nameEn ?? "",
    quantity: item.quantity,
    minStockAlert: item.minStockAlert,
    costValue: parseFloat(item.costValue),
    createdAt: item.createdAt?.toISOString?.() ?? item.createdAt,
  };
}

router.get("/inventory", requireAdmin, async (_req, res): Promise<void> => {
  const items = await db.select().from(inventoryTable).orderBy(inventoryTable.id);
  const enriched = await Promise.all(items.map(enrichItem));
  res.json(enriched);
});

router.post("/inventory", requireAdmin, async (req, res): Promise<void> => {
  const { productId, color, size, quantity, minStockAlert, costValue, location } = req.body;
  const [item] = await db.insert(inventoryTable).values({
    productId, color, size, quantity: quantity ?? 0,
    minStockAlert: minStockAlert ?? 5,
    costValue: String(costValue ?? 0),
    location: location ?? null,
  }).returning();
  res.status(201).json(await enrichItem(item));
});

router.patch("/inventory/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const updates: any = {};
  if (req.body.quantity !== undefined) updates.quantity = req.body.quantity;
  if (req.body.minStockAlert !== undefined) updates.minStockAlert = req.body.minStockAlert;
  if (req.body.costValue !== undefined) updates.costValue = String(req.body.costValue);
  if (req.body.location !== undefined) updates.location = req.body.location;
  const [item] = await db.update(inventoryTable).set(updates).where(eq(inventoryTable.id, id)).returning();
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichItem(item));
});

router.get("/inventory/movements", requireAdmin, async (_req, res): Promise<void> => {
  const movements = await db.select().from(inventoryMovementsTable).orderBy(inventoryMovementsTable.id);
  const enriched = await Promise.all(movements.map(async (m) => {
    const [inv] = await db.select().from(inventoryTable).where(eq(inventoryTable.id, m.inventoryItemId));
    const [product] = inv ? await db.select().from(productsTable).where(eq(productsTable.id, inv.productId)) : [null];
    return {
      ...m,
      productNameAr: product?.nameAr ?? "",
      productNameEn: product?.nameEn ?? "",
      color: inv?.color ?? "",
      size: inv?.size ?? "",
      createdAt: m.createdAt?.toISOString?.() ?? m.createdAt,
    };
  }));
  res.json(enriched);
});

router.get("/inventory/low-stock", requireAdmin, async (_req, res): Promise<void> => {
  const items = await db.select().from(inventoryTable);
  const low = items.filter(i => i.quantity <= i.minStockAlert);
  const enriched = await Promise.all(low.map(enrichItem));
  res.json(enriched);
});

export default router;
