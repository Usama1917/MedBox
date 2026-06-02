import { pgTable, text, serial, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shippingRulesTable = pgTable("shipping_rules", {
  id: serial("id").primaryKey(),
  province: text("province").notNull().unique(),
  provinceAr: text("province_ar").notNull(),
  actualCost: numeric("actual_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  customerPrice: numeric("customer_price", { precision: 10, scale: 2 }).notNull().default("0"),
});

export const insertShippingRuleSchema = createInsertSchema(shippingRulesTable).omit({ id: true });
export type InsertShippingRule = z.infer<typeof insertShippingRuleSchema>;
export type ShippingRule = typeof shippingRulesTable.$inferSelect;
