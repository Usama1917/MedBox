import { Router, IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, generateToken, requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user || !user.isActive) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  if (user.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = generateToken(user.id, user.role);
  const safeUser = { id: user.id, username: user.username, role: user.role, nameAr: user.nameAr, nameEn: user.nameEn, isActive: user.isActive, createdAt: user.createdAt.toISOString() };
  res.json({ user: safeUser, token });
});

router.post("/auth/logout", (_req, res): void => {
  res.json({ success: true });
});

router.get("/auth/me", requireAuth, (req, res): void => {
  const user = (req as any).user;
  res.json({ id: user.id, username: user.username, role: user.role, nameAr: user.nameAr, nameEn: user.nameEn, isActive: user.isActive, createdAt: user.createdAt.toISOString() });
});

export default router;
