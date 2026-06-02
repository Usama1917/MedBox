import { pgTable, text, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  companyNameAr: text("company_name_ar").notNull().default("ميدبوكس"),
  companyNameEn: text("company_name_en").notNull().default("MedBox"),
  defaultLanguage: text("default_language").notNull().default("ar"),
  expenseCategories: text("expense_categories"),
  paymentMethods: text("payment_methods"),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
