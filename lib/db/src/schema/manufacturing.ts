import { pgTable, text, serial, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productionBatchesTable = pgTable("production_batches", {
  id: serial("id").primaryKey(),
  batchNumber: text("batch_number").notNull(),
  productId: integer("product_id").notNull(),
  rawMaterial: text("raw_material"),
  quantityPlanned: integer("quantity_planned").notNull().default(0),
  quantityProduced: integer("quantity_produced").notNull().default(0),
  factoryName: text("factory_name").notNull(),
  manufacturingCost: numeric("manufacturing_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  additionalCosts: numeric("additional_costs", { precision: 10, scale: 2 }).notNull().default("0"),
  paidAmount: numeric("paid_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("planned"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  completionDate: timestamp("completion_date", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProductionBatchSchema = createInsertSchema(productionBatchesTable).omit({ id: true, createdAt: true });
export type InsertProductionBatch = z.infer<typeof insertProductionBatchSchema>;
export type ProductionBatch = typeof productionBatchesTable.$inferSelect;
