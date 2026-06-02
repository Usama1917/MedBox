import { db, usersTable, productsTable, inventoryTable, inventoryMovementsTable, customersTable, ordersTable, shippingRulesTable, settingsTable } from "@workspace/db";
import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "medbox_salt").digest("hex");
}

async function seed() {
  console.log("Seeding database...");

  // Users
  await db.delete(usersTable);
  await db.insert(usersTable).values([
    { username: "admin", passwordHash: hashPassword("admin123"), role: "admin", nameAr: "المدير", nameEn: "Admin", isActive: true },
    { username: "employee1", passwordHash: hashPassword("emp123"), role: "employee", nameAr: "أحمد علي", nameEn: "Ahmed Ali", isActive: true },
  ]);
  console.log("Users seeded");

  // Settings
  await db.delete(settingsTable);
  await db.insert(settingsTable).values({
    companyNameAr: "ميدبوكس",
    companyNameEn: "MedBox",
    defaultLanguage: "ar",
    expenseCategories: JSON.stringify(["إيجار", "كهرباء", "رواتب", "تسويق", "شحن", "صيانة", "أخرى"]),
    paymentMethods: JSON.stringify(["cash", "instapay", "bank_transfer", "vodafone_cash"]),
  });
  console.log("Settings seeded");

  // Shipping rules for all Egyptian governorates
  await db.delete(shippingRulesTable);
  await db.insert(shippingRulesTable).values([
    { province: "Cairo", provinceAr: "القاهرة", actualCost: "35", customerPrice: "55" },
    { province: "Giza", provinceAr: "الجيزة", actualCost: "35", customerPrice: "55" },
    { province: "Alexandria", provinceAr: "الإسكندرية", actualCost: "45", customerPrice: "65" },
    { province: "Qalyubia", provinceAr: "القليوبية", actualCost: "40", customerPrice: "60" },
    { province: "Sharqia", provinceAr: "الشرقية", actualCost: "45", customerPrice: "65" },
    { province: "Dakahlia", provinceAr: "الدقهلية", actualCost: "45", customerPrice: "65" },
    { province: "Gharbia", provinceAr: "الغربية", actualCost: "45", customerPrice: "65" },
    { province: "Monufia", provinceAr: "المنوفية", actualCost: "45", customerPrice: "65" },
    { province: "Kafr El Sheikh", provinceAr: "كفر الشيخ", actualCost: "50", customerPrice: "70" },
    { province: "Beheira", provinceAr: "البحيرة", actualCost: "50", customerPrice: "70" },
    { province: "Ismailia", provinceAr: "الإسماعيلية", actualCost: "45", customerPrice: "65" },
    { province: "Port Said", provinceAr: "بور سعيد", actualCost: "55", customerPrice: "75" },
    { province: "Suez", provinceAr: "السويس", actualCost: "50", customerPrice: "70" },
    { province: "Damietta", provinceAr: "دمياط", actualCost: "50", customerPrice: "70" },
    { province: "Faiyum", provinceAr: "الفيوم", actualCost: "50", customerPrice: "70" },
    { province: "Beni Suef", provinceAr: "بني سويف", actualCost: "55", customerPrice: "75" },
    { province: "Minya", provinceAr: "المنيا", actualCost: "60", customerPrice: "80" },
    { province: "Asyut", provinceAr: "أسيوط", actualCost: "65", customerPrice: "85" },
    { province: "Sohag", provinceAr: "سوهاج", actualCost: "70", customerPrice: "90" },
    { province: "Qena", provinceAr: "قنا", actualCost: "75", customerPrice: "95" },
    { province: "Luxor", provinceAr: "الأقصر", actualCost: "80", customerPrice: "100" },
    { province: "Aswan", provinceAr: "أسوان", actualCost: "85", customerPrice: "105" },
    { province: "Matrouh", provinceAr: "مطروح", actualCost: "70", customerPrice: "90" },
    { province: "North Sinai", provinceAr: "شمال سيناء", actualCost: "75", customerPrice: "95" },
    { province: "South Sinai", provinceAr: "جنوب سيناء", actualCost: "80", customerPrice: "100" },
    { province: "Red Sea", provinceAr: "البحر الأحمر", actualCost: "80", customerPrice: "100" },
    { province: "New Valley", provinceAr: "الوادي الجديد", actualCost: "90", customerPrice: "110" },
  ]);
  console.log("Shipping rules seeded");

  // Products
  await db.delete(productsTable);
  const [scrub1] = await db.insert(productsTable).values([
    {
      nameAr: "سكراب طبي قطن",
      nameEn: "Medical Cotton Scrubs",
      category: "scrubs",
      defaultSellingPrice: "350",
      defaultCost: "180",
      sizes: ["S", "M", "L", "XL", "2XL", "3XL"],
      colors: ["أبيض", "أزرق سماوي", "أخضر زيتي", "رمادي"],
      sizePriceOverrides: JSON.stringify({ "2XL": 380, "3XL": 400 }),
      sizeCostOverrides: JSON.stringify({ "2XL": 200, "3XL": 220 }),
      isActive: true,
    },
    {
      nameAr: "سكراب بوليستر مميز",
      nameEn: "Premium Polyester Scrubs",
      category: "scrubs",
      defaultSellingPrice: "420",
      defaultCost: "210",
      sizes: ["S", "M", "L", "XL", "2XL"],
      colors: ["نيلي", "أخضر غامق", "بورقان"],
      sizePriceOverrides: null,
      sizeCostOverrides: null,
      isActive: true,
    },
    {
      nameAr: "كاب طبي",
      nameEn: "Medical Cap",
      category: "accessories",
      defaultSellingPrice: "50",
      defaultCost: "20",
      sizes: ["Free Size"],
      colors: ["أبيض", "أزرق", "أخضر"],
      sizePriceOverrides: null,
      sizeCostOverrides: null,
      isActive: true,
    },
  ]).returning();

  const products = await db.select().from(productsTable);
  console.log("Products seeded");

  // Inventory
  await db.delete(inventoryTable);
  const invEntries = [];
  for (const product of products) {
    for (const color of product.colors) {
      for (const size of product.sizes) {
        invEntries.push({
          productId: product.id,
          color,
          size,
          quantity: Math.floor(Math.random() * 20) + 2,
          minStockAlert: 3,
          costValue: product.defaultCost,
        });
      }
    }
  }
  await db.insert(inventoryTable).values(invEntries);
  console.log("Inventory seeded");

  // Customers
  await db.delete(customersTable);
  await db.insert(customersTable).values([
    { name: "سارة حسين", phone1: "01001234567", phone2: "01501234567", province: "Cairo", address: "شارع التحرير، وسط البلد" },
    { name: "محمد أحمد", phone1: "01111234567", phone2: null, province: "Alexandria", address: "سموحة" },
    { name: "نورا خالد", phone1: "01221234567", phone2: "01001111222", province: "Giza", address: "المهندسين" },
    { name: "عمر إبراهيم", phone1: "01551234567", phone2: null, province: "Sharqia", address: "الزقازيق" },
    { name: "منى مصطفى", phone1: "01991234567", phone2: "01121212121", province: "Dakahlia", address: "المنصورة، شارع الجمهورية" },
  ]);
  console.log("Customers seeded");

  // Sample orders
  const customers = await db.select().from(customersTable);
  const [adminUser] = await db.select().from(usersTable);
  await db.delete(ordersTable);
  await db.insert(ordersTable).values([
    {
      customerId: customers[0].id,
      productId: products[0].id,
      color: "أبيض",
      size: "M",
      quantity: 1,
      status: "delivered",
      sellingPrice: "350",
      customerShippingPrice: "55",
      actualShippingCost: "35",
      productCost: "180",
      paymentMethod: "cash",
      province: "Cairo",
      address: "شارع التحرير",
      orderSummaryAr: "المنتج: سكراب طبي قطن - اللون: أبيض - المقاس: M - السعر: 350 - الشحن: 55",
      orderSummaryEn: "Product: Medical Cotton Scrubs - Color: أبيض - Size: M - Price: 350 - Shipping: 55",
      orderDate: new Date(Date.now() - 7 * 86400000),
      createdByUserId: adminUser.id,
    },
    {
      customerId: customers[1].id,
      productId: products[1].id,
      color: "نيلي",
      size: "L",
      quantity: 2,
      status: "shipped",
      sellingPrice: "420",
      customerShippingPrice: "65",
      actualShippingCost: "45",
      productCost: "210",
      paymentMethod: "instapay",
      province: "Alexandria",
      address: "سموحة",
      orderSummaryAr: "المنتج: سكراب بوليستر مميز - اللون: نيلي - المقاس: L - السعر: 420 - الشحن: 65",
      orderSummaryEn: "Product: Premium Polyester Scrubs - Color: نيلي - Size: L - Price: 420 - Shipping: 65",
      orderDate: new Date(Date.now() - 3 * 86400000),
      createdByUserId: adminUser.id,
    },
    {
      customerId: customers[2].id,
      productId: products[0].id,
      color: "أزرق سماوي",
      size: "S",
      quantity: 1,
      status: "pending",
      sellingPrice: "350",
      customerShippingPrice: "55",
      actualShippingCost: "35",
      productCost: "180",
      paymentMethod: "cash",
      province: "Giza",
      address: "المهندسين",
      orderSummaryAr: "المنتج: سكراب طبي قطن - اللون: أزرق سماوي - المقاس: S - السعر: 350 - الشحن: 55",
      orderSummaryEn: "Product: Medical Cotton Scrubs - Color: أزرق سماوي - Size: S - Price: 350 - Shipping: 55",
      orderDate: new Date(),
      createdByUserId: adminUser.id,
    },
  ]);
  console.log("Orders seeded");

  console.log("Database seeded successfully!");
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
