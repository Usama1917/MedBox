import { pgTable, text, serial, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const inventoryTable = pgTable("inventory", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  color: text("color").notNull(),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull().default(0),
  minStockAlert: integer("min_stock_alert").notNull().default(5),
  costValue: numeric("cost_value", { precision: 10, scale: 2 }).notNull().default("0"),
  location: text("location"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const inventoryMovementsTable = pgTable("inventory_movements", {
  id: serial("id").primaryKey(),
  inventoryItemId: integer("inventory_item_id").notNull(),
  movementType: text("movement_type").notNull(),
  quantity: integer("quantity").notNull(),
  relatedOrderId: integer("related_order_id"),
  relatedPurchaseId: integer("related_purchase_id"),
  notes: text("notes"),
  userId: integer("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertInventorySchema = createInsertSchema(inventoryTable).omit({ id: true, createdAt: true });
export const insertInventoryMovementSchema = createInsertSchema(inventoryMovementsTable).omit({ id: true, createdAt: true });
export type InsertInventory = z.infer<typeof insertInventorySchema>;
export type InsertInventoryMovement = z.infer<typeof insertInventoryMovementSchema>;
export type InventoryItem = typeof inventoryTable.$inferSelect;
export type InventoryMovement = typeof inventoryMovementsTable.$inferSelect;
