import { Router, IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";
import { hashPassword } from "../lib/auth";

const router: IRouter = Router();

function safeUser(u: any) {
  return { id: u.id, username: u.username, role: u.role, nameAr: u.nameAr, nameEn: u.nameEn, isActive: u.isActive, createdAt: u.createdAt?.toISOString?.() ?? u.createdAt };
}

router.get("/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(usersTable.id);
  res.json(users.map(safeUser));
});

router.get("/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(safeUser(user));
});

router.post("/users", requireAdmin, async (req, res): Promise<void> => {
  const { username, password, role, nameAr, nameEn } = req.body;
  if (!username || !password || !role || !nameAr || !nameEn) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }
  const [user] = await db.insert(usersTable).values({ username, passwordHash: hashPassword(password), role, nameAr, nameEn }).returning();
  res.status(201).json(safeUser(user));
});

router.patch("/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const { role, nameAr, nameEn, isActive, password } = req.body;
  const updates: any = {};
  if (role !== undefined) updates.role = role;
  if (nameAr !== undefined) updates.nameAr = nameAr;
  if (nameEn !== undefined) updates.nameEn = nameEn;
  if (isActive !== undefined) updates.isActive = isActive;
  if (password) updates.passwordHash = hashPassword(password);
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(safeUser(user));
});

router.delete("/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.sendStatus(204);
});

export default router;
