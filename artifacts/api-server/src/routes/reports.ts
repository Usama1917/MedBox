import { Router, IRouter } from "express";
import { db, ordersTable, expensesTable, inventoryTable, productsTable, paymentsTable, productionBatchesTable, shippingSettlementsTable } from "@workspace/db";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

router.get("/reports/dashboard", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);
  const expenses = await db.select().from(expensesTable);
  const inventory = await db.select().from(inventoryTable);
  const payments = await db.select().from(paymentsTable);
  const batches = await db.select().from(productionBatchesTable);

  const validOrders = orders.filter(o => o.status === "delivered" || o.status === "shipped");
  const totalRevenue = validOrders.reduce((s, o) => s + parseFloat(String(o.sellingPrice)) * o.quantity + parseFloat(String(o.customerShippingPrice)), 0);
  const totalCOGS = validOrders.reduce((s, o) => s + parseFloat(String(o.productCost)) * o.quantity, 0);
  const grossProfit = totalRevenue - totalCOGS;
  const operatingExpenses = expenses.reduce((s, e) => s + parseFloat(String(e.amount)), 0);
  const netProfit = grossProfit - operatingExpenses;
  const inventoryValue = inventory.reduce((s, i) => s + parseFloat(String(i.costValue)) * i.quantity, 0);
  const cashCollected = payments.filter(p => p.direction === "incoming").reduce((s, p) => s + parseFloat(String(p.amount)), 0);
  const amountsOwed = payments.filter(p => p.direction === "outgoing").reduce((s, p) => s + parseFloat(String(p.amount)), 0);
  const factoryDebt = batches.reduce((s, b) => {
    const total = parseFloat(String(b.manufacturingCost)) + parseFloat(String(b.additionalCosts));
    const paid = parseFloat(String(b.paidAmount));
    return s + Math.max(0, total - paid);
  }, 0);

  res.json({
    totalRevenue,
    totalOrders: orders.length,
    pendingOrders: orders.filter(o => o.status === "pending").length,
    shippedOrders: orders.filter(o => o.status === "shipped").length,
    deliveredOrders: orders.filter(o => o.status === "delivered").length,
    returnedOrders: orders.filter(o => o.status === "returned").length,
    totalCOGS,
    grossProfit,
    operatingExpenses,
    netProfit,
    inventoryValue,
    cashCollected,
    amountsOwed,
    factoryDebt,
  });
});

router.get("/reports/sales", requireAdmin, async (req, res): Promise<void> => {
  const { from, to, groupBy } = req.query as Record<string, string>;
  let orders = await db.select().from(ordersTable);
  orders = orders.filter(o => o.status === "delivered" || o.status === "shipped");
  if (from) orders = orders.filter(o => new Date(o.orderDate) >= new Date(from));
  if (to) orders = orders.filter(o => new Date(o.orderDate) <= new Date(to));

  const grouped: Record<string, { revenue: number; orders: number; cogs: number }> = {};
  for (const o of orders) {
    const d = new Date(o.orderDate);
    let key: string;
    if (groupBy === "month") key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    else key = d.toISOString().slice(0, 10);
    if (!grouped[key]) grouped[key] = { revenue: 0, orders: 0, cogs: 0 };
    grouped[key].revenue += parseFloat(String(o.sellingPrice)) * o.quantity;
    grouped[key].orders += 1;
    grouped[key].cogs += parseFloat(String(o.productCost)) * o.quantity;
  }
  const result = Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([period, data]) => ({
    period, revenue: data.revenue, orders: data.orders, cogs: data.cogs, grossProfit: data.revenue - data.cogs,
  }));
  res.json(result);
});

router.get("/reports/orders-by-status", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);
  const statusMap: Record<string, number> = {};
  for (const o of orders) statusMap[o.status] = (statusMap[o.status] ?? 0) + 1;
  res.json(Object.entries(statusMap).map(([status, count]) => ({ status, count })));
});

router.get("/reports/orders-by-province", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);
  const map: Record<string, { count: number; revenue: number }> = {};
  for (const o of orders) {
    if (!map[o.province]) map[o.province] = { count: 0, revenue: 0 };
    map[o.province].count++;
    map[o.province].revenue += parseFloat(String(o.sellingPrice)) * o.quantity;
  }
  res.json(Object.entries(map).map(([province, d]) => ({ province, count: d.count, revenue: d.revenue })));
});

router.get("/reports/top-products", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);
  const products = await db.select().from(productsTable);
  const map: Record<number, { totalSold: number; totalRevenue: number }> = {};
  for (const o of orders.filter(o => o.status === "delivered" || o.status === "shipped")) {
    if (!map[o.productId]) map[o.productId] = { totalSold: 0, totalRevenue: 0 };
    map[o.productId].totalSold += o.quantity;
    map[o.productId].totalRevenue += parseFloat(String(o.sellingPrice)) * o.quantity;
  }
  const result = Object.entries(map).map(([productId, d]) => {
    const product = products.find(p => p.id === parseInt(productId, 10));
    return { productId: parseInt(productId, 10), productNameAr: product?.nameAr ?? "", productNameEn: product?.nameEn ?? "", ...d };
  }).sort((a, b) => b.totalSold - a.totalSold).slice(0, 10);
  res.json(result);
});

router.get("/reports/expenses-by-category", requireAdmin, async (req, res): Promise<void> => {
  const { from, to } = req.query as Record<string, string>;
  let expenses = await db.select().from(expensesTable);
  if (from) expenses = expenses.filter(e => new Date(e.date) >= new Date(from));
  if (to) expenses = expenses.filter(e => new Date(e.date) <= new Date(to));
  const map: Record<string, number> = {};
  for (const e of expenses) map[e.category] = (map[e.category] ?? 0) + parseFloat(String(e.amount));
  res.json(Object.entries(map).map(([category, total]) => ({ category, total })));
});

router.get("/reports/profit", requireAdmin, async (req, res): Promise<void> => {
  const { from, to } = req.query as Record<string, string>;
  let orders = await db.select().from(ordersTable);
  let expenses = await db.select().from(expensesTable);
  if (from) {
    orders = orders.filter(o => new Date(o.orderDate) >= new Date(from));
    expenses = expenses.filter(e => new Date(e.date) >= new Date(from));
  }
  if (to) {
    orders = orders.filter(o => new Date(o.orderDate) <= new Date(to));
    expenses = expenses.filter(e => new Date(e.date) <= new Date(to));
  }
  const validOrders = orders.filter(o => o.status === "delivered" || o.status === "shipped");
  const revenue = validOrders.reduce((s, o) => s + parseFloat(String(o.sellingPrice)) * o.quantity, 0);
  const cogs = validOrders.reduce((s, o) => s + parseFloat(String(o.productCost)) * o.quantity, 0);
  const grossProfit = revenue - cogs;
  const operatingExpenses = expenses.reduce((s, e) => s + parseFloat(String(e.amount)), 0);
  const netProfit = grossProfit - operatingExpenses;
  const shippingCollected = validOrders.reduce((s, o) => s + parseFloat(String(o.customerShippingPrice)), 0);
  const actualShippingCost = validOrders.reduce((s, o) => s + parseFloat(String(o.actualShippingCost)), 0);
  res.json({
    revenue, cogs, grossProfit, grossMargin: revenue > 0 ? grossProfit / revenue : 0,
    operatingExpenses, netProfit, shippingCollected, actualShippingCost, shippingProfitLoss: shippingCollected - actualShippingCost,
  });
});

router.get("/reports/inventory-value", requireAdmin, async (_req, res): Promise<void> => {
  const items = await db.select().from(inventoryTable);
  const totalValue = items.reduce((s, i) => s + parseFloat(String(i.costValue)) * i.quantity, 0);
  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
  res.json({ totalValue, totalItems: items.length, totalUnits });
});

router.get("/reports/shipping", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);

  const byStatusMap: Record<string, number> = {};
  for (const o of orders) {
    const ss = o.shippingStatus ?? "not_uploaded";
    byStatusMap[ss] = (byStatusMap[ss] ?? 0) + 1;
  }
  const byStatus = Object.entries(byStatusMap).map(([shippingStatus, count]) => ({ shippingStatus, count }));

  const sentOrders = orders.filter(o => !["not_uploaded", "ready_for_shipping"].includes(o.shippingStatus ?? "not_uploaded"));
  const totalExpected = sentOrders.reduce((s, o) => s + parseFloat(String(o.sellingPrice)) * o.quantity + parseFloat(String(o.customerShippingPrice)), 0);
  const totalCollected = orders.reduce((s, o) => s + parseFloat(String(o.collectedByCourier ?? "0")), 0);
  const totalTransferred = orders.reduce((s, o) => s + parseFloat(String(o.transferredToUs ?? "0")), 0);
  const totalUnsettled = totalExpected - totalTransferred;
  const totalShippingCost = sentOrders.reduce((s, o) => s + parseFloat(String(o.actualShippingCost)), 0);
  const shippingRevenue = sentOrders.reduce((s, o) => s + parseFloat(String(o.customerShippingPrice)), 0);
  const shippingPL = shippingRevenue - totalShippingCost;

  const returnedOrders = orders.filter(o => o.shippingStatus === "returned_to_sender");
  const returnRate = sentOrders.length > 0 ? returnedOrders.length / sentOrders.length : 0;

  const byProvinceMap: Record<string, { total: number; returned: number }> = {};
  for (const o of sentOrders) {
    if (!byProvinceMap[o.province]) byProvinceMap[o.province] = { total: 0, returned: 0 };
    byProvinceMap[o.province].total++;
    if (o.shippingStatus === "returned_to_sender") byProvinceMap[o.province].returned++;
  }
  const byProvince = Object.entries(byProvinceMap).map(([province, d]) => ({
    province,
    total: d.total,
    returned: d.returned,
    returnRate: d.total > 0 ? d.returned / d.total : 0,
  })).sort((a, b) => b.returned - a.returned);

  res.json({ byStatus, totalExpected, totalCollected, totalTransferred, totalUnsettled, totalShippingCost, shippingPL, returnRate, byProvince });
});

export default router;
