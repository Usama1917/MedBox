import { pgTable, text, serial, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shippingSettlementsTable = pgTable("shipping_settlements", {
  id: serial("id").primaryKey(),
  shippingCompanyName: text("shipping_company_name").notNull(),
  settlementDate: text("settlement_date").notNull(),
  transferredAmount: numeric("transferred_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  expectedAmount: numeric("expected_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  paymentMethod: text("payment_method"),
  bank: text("bank"),
  orderIds: text("order_ids"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertShippingSettlementSchema = createInsertSchema(shippingSettlementsTable).omit({ id: true, createdAt: true });
export type InsertShippingSettlement = z.infer<typeof insertShippingSettlementSchema>;
export type ShippingSettlement = typeof shippingSettlementsTable.$inferSelect;
