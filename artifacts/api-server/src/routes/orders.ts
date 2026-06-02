import { Router, IRouter } from "express";
import { db, ordersTable, productsTable, customersTable, inventoryTable, inventoryMovementsTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function fmtOrder(o: any, product?: any, customer?: any) {
  return {
    ...o,
    sellingPrice: parseFloat(String(o.sellingPrice)),
    customerShippingPrice: parseFloat(String(o.customerShippingPrice)),
    actualShippingCost: parseFloat(String(o.actualShippingCost)),
    productCost: parseFloat(String(o.productCost)),
    collectedByCourier: parseFloat(String(o.collectedByCourier ?? "0")),
    transferredToUs: parseFloat(String(o.transferredToUs ?? "0")),
    productNameAr: product?.nameAr ?? "",
    productNameEn: product?.nameEn ?? "",
    customerName: customer?.name ?? "",
    customerPhone1: customer?.phone1 ?? "",
    customerPhone2: customer?.phone2 ?? null,
    orderDate: o.orderDate?.toISOString?.() ?? o.orderDate,
    createdAt: o.createdAt?.toISOString?.() ?? o.createdAt,
    shippingStatus: o.shippingStatus ?? "not_uploaded",
  };
}

async function enrichOrder(o: any) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, o.productId));
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, o.customerId));
  return fmtOrder(o, product, customer);
}

router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { status, shippingStatus, customerId, from, to } = req.query as Record<string, string>;
  let orders = await db.select().from(ordersTable).orderBy(ordersTable.id);
  if (user.role === "employee") orders = orders.filter(o => o.createdByUserId === user.id);
  if (status) orders = orders.filter(o => o.status === status);
  if (shippingStatus) orders = orders.filter(o => (o.shippingStatus ?? "not_uploaded") === shippingStatus);
  if (customerId) orders = orders.filter(o => o.customerId === parseInt(customerId, 10));
  if (from) orders = orders.filter(o => new Date(o.orderDate) >= new Date(from));
  if (to) orders = orders.filter(o => new Date(o.orderDate) <= new Date(to));
  const enriched = await Promise.all(orders.map(enrichOrder));
  res.json(enriched);
});

router.get("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [o] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!o) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichOrder(o));
});

router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { customerId, productId, color, size, quantity, province, city, address, sellingPrice, customerShippingPrice, actualShippingCost, productCost, paymentMethod, notes, orderDate, status } = req.body;
  const product = await db.select().from(productsTable).where(eq(productsTable.id, productId)).then(r => r[0]);
  const customer = await db.select().from(customersTable).where(eq(customersTable.id, customerId)).then(r => r[0]);
  const qty = parseInt(String(quantity), 10);
  const summaryAr = `المنتج: ${product?.nameAr ?? ""} - اللون: ${color} - المقاس: ${size} - السعر: ${sellingPrice} - الشحن: ${customerShippingPrice}`;
  const summaryEn = `Product: ${product?.nameEn ?? ""} - Color: ${color} - Size: ${size} - Price: ${sellingPrice} - Shipping: ${customerShippingPrice}`;
  const [order] = await db.insert(ordersTable).values({
    customerId, productId, color, size, quantity: qty,
    status: status ?? "pending",
    shippingStatus: "not_uploaded",
    sellingPrice: String(sellingPrice ?? 0),
    customerShippingPrice: String(customerShippingPrice ?? 0),
    actualShippingCost: String(actualShippingCost ?? 0),
    productCost: user.role === "admin" ? String(productCost ?? 0) : "0",
    collectedByCourier: "0",
    transferredToUs: "0",
    paymentMethod: paymentMethod ?? "cash",
    province: province ?? "",
    city: city ?? null,
    address: address ?? "",
    notes: notes ?? null,
    orderSummaryAr: summaryAr,
    orderSummaryEn: summaryEn,
    orderDate: orderDate ? new Date(orderDate) : new Date(),
    createdByUserId: user.id,
  }).returning();
  res.status(201).json(fmtOrder(order, product, customer));
});

router.patch("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (user.role === "employee" && existing.status !== "pending") {
    res.status(403).json({ error: "Employees can only edit pending orders" }); return;
  }
  const updates: any = {};
  for (const f of ["color", "size", "paymentMethod", "province", "city", "address", "notes"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  if (req.body.quantity !== undefined) updates.quantity = parseInt(String(req.body.quantity), 10);
  for (const f of ["sellingPrice", "customerShippingPrice", "actualShippingCost"]) {
    if (req.body[f] !== undefined) updates[f] = String(req.body[f]);
  }
  if (user.role === "admin" && req.body.productCost !== undefined) updates.productCost = String(req.body.productCost);
  const [order] = await db.update(ordersTable).set(updates).where(eq(ordersTable.id, id)).returning();
  res.json(await enrichOrder(order));
});

router.patch("/orders/:id/status", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const { status } = req.body;
  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  const prevStatus = existing.status;

  if (status === "shipped" && prevStatus !== "shipped" && prevStatus !== "delivered") {
    const invItems = await db.select().from(inventoryTable).where(
      and(eq(inventoryTable.productId, existing.productId), eq(inventoryTable.color, existing.color), eq(inventoryTable.size, existing.size))
    );
    const inv = invItems[0];
    if (!inv) { res.status(400).json({ error: "Inventory item not found" }); return; }
    if (inv.quantity < existing.quantity) { res.status(400).json({ error: "Insufficient stock" }); return; }
    await db.update(inventoryTable).set({ quantity: inv.quantity - existing.quantity }).where(eq(inventoryTable.id, inv.id));
    await db.insert(inventoryMovementsTable).values({ inventoryItemId: inv.id, movementType: "stock_out", quantity: existing.quantity, relatedOrderId: id, userId: user.id });
  }

  if (status === "returned" && (prevStatus === "shipped" || prevStatus === "delivered" || prevStatus === "sent_to_shipping")) {
    const invItems = await db.select().from(inventoryTable).where(
      and(eq(inventoryTable.productId, existing.productId), eq(inventoryTable.color, existing.color), eq(inventoryTable.size, existing.size))
    );
    const inv = invItems[0];
    if (inv) {
      await db.update(inventoryTable).set({ quantity: inv.quantity + existing.quantity }).where(eq(inventoryTable.id, inv.id));
      await db.insert(inventoryMovementsTable).values({ inventoryItemId: inv.id, movementType: "return", quantity: existing.quantity, relatedOrderId: id, userId: user.id });
    }
  }

  const [order] = await db.update(ordersTable).set({ status }).where(eq(ordersTable.id, id)).returning();
  res.json(await enrichOrder(order));
});

router.patch("/orders/:id/shipping-status", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const { shippingStatus, shippingCompanyName, shippingTrackingCode, collectedByCourier, transferredToUs, settlementId } = req.body;
  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }

  const updates: any = { shippingStatus };
  if (shippingCompanyName !== undefined) updates.shippingCompanyName = shippingCompanyName;
  if (shippingTrackingCode !== undefined) updates.shippingTrackingCode = shippingTrackingCode;
  if (collectedByCourier !== undefined) updates.collectedByCourier = String(collectedByCourier);
  if (transferredToUs !== undefined) updates.transferredToUs = String(transferredToUs);
  if (settlementId !== undefined) updates.settlementId = settlementId;

  const [order] = await db.update(ordersTable).set(updates).where(eq(ordersTable.id, id)).returning();
  res.json(await enrichOrder(order));
});

router.post("/orders/shipping-export", requireAdmin, async (req, res): Promise<void> => {
  const { orderIds, shippingCompanyName } = req.body as { orderIds: number[]; shippingCompanyName: string };
  if (!orderIds || orderIds.length === 0) { res.status(400).json({ error: "No order IDs provided" }); return; }

  await db.update(ordersTable)
    .set({ shippingStatus: "uploaded_to_company", shippingCompanyName, status: "sent_to_shipping" })
    .where(inArray(ordersTable.id, orderIds));

  const updatedOrders = await db.select().from(ordersTable).where(inArray(ordersTable.id, orderIds));
  const enriched = await Promise.all(updatedOrders.map(enrichOrder));
  res.json({ orders: enriched, count: enriched.length });
});

router.patch("/orders/bulk-shipping-status", requireAdmin, async (req, res): Promise<void> => {
  const { orderIds, shippingStatus, shippingCompanyName } = req.body as { orderIds: number[]; shippingStatus: string; shippingCompanyName?: string };
  if (!orderIds || orderIds.length === 0) { res.status(400).json({ error: "No order IDs provided" }); return; }

  const updates: any = { shippingStatus };
  if (shippingCompanyName) updates.shippingCompanyName = shippingCompanyName;
  await db.update(ordersTable).set(updates).where(inArray(ordersTable.id, orderIds));
  res.json({ updated: orderIds.length });
});

router.delete("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(ordersTable).where(eq(ordersTable.id, id));
  res.sendStatus(204);
});

export default router;
