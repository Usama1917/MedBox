import { pgTable, text, serial, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  productId: integer("product_id").notNull(),
  color: text("color").notNull(),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull().default(1),
  status: text("status").notNull().default("pending"),
  sellingPrice: numeric("selling_price", { precision: 10, scale: 2 }).notNull().default("0"),
  customerShippingPrice: numeric("customer_shipping_price", { precision: 10, scale: 2 }).notNull().default("0"),
  actualShippingCost: numeric("actual_shipping_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  productCost: numeric("product_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  paymentMethod: text("payment_method").notNull().default("cash"),
  province: text("province").notNull().default(""),
  city: text("city"),
  address: text("address").notNull().default(""),
  notes: text("notes"),
  orderSummaryAr: text("order_summary_ar"),
  orderSummaryEn: text("order_summary_en"),
  orderDate: timestamp("order_date", { withTimezone: true }).notNull().defaultNow(),
  createdByUserId: integer("created_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;
