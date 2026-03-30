import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { subscriptionsTable, paymentsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { addDays, addMonths, addYears, addWeeks, differenceInDays } from "date-fns";

const router: IRouter = Router();

function getUserId(req: any): string | null {
  return (req.session as any)?.userId || null;
}

function computeNextRenewal(startDate: string, billingCycle: string): Date {
  const now = new Date();
  let next = new Date(startDate);
  while (next <= now) {
    if (billingCycle === "monthly") next = addMonths(next, 1);
    else if (billingCycle === "yearly") next = addYears(next, 1);
    else if (billingCycle === "weekly") next = addWeeks(next, 1);
    else next = addMonths(next, 1);
  }
  return next;
}

function isWasted(lastUsedDate: string | null): boolean {
  if (!lastUsedDate) return false;
  return differenceInDays(new Date(), new Date(lastUsedDate)) > 7;
}

router.get("/", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const subs = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.userId, userId));
  res.json(subs);
});

router.post("/", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { name, price, billingCycle, startDate, autoRenew, category, logoColor } = req.body;
  if (!name || price === undefined || !billingCycle || !startDate || !category) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const nextRenewalDate = computeNextRenewal(startDate, billingCycle).toISOString().split("T")[0];
  const [sub] = await db
    .insert(subscriptionsTable)
    .values({
      userId,
      name,
      price: String(price),
      billingCycle,
      startDate,
      nextRenewalDate,
      autoRenew: autoRenew ?? true,
      category,
      logoColor: logoColor || "#7c3aed",
      isActive: true,
      isWasted: false,
    })
    .returning();
  res.status(201).json(sub);
});

router.get("/:id", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  const [sub] = await db
    .select()
    .from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.id, id), eq(subscriptionsTable.userId, userId)));
  if (!sub) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(sub);
});

router.put("/:id", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  const { name, price, billingCycle, startDate, autoRenew, category, logoColor, isActive } = req.body;

  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (price !== undefined) updateData.price = String(price);
  if (billingCycle !== undefined) updateData.billingCycle = billingCycle;
  if (startDate !== undefined) {
    updateData.startDate = startDate;
    const cycle = billingCycle || "monthly";
    updateData.nextRenewalDate = computeNextRenewal(startDate, cycle).toISOString().split("T")[0];
  }
  if (autoRenew !== undefined) updateData.autoRenew = autoRenew;
  if (category !== undefined) updateData.category = category;
  if (logoColor !== undefined) updateData.logoColor = logoColor;
  if (isActive !== undefined) updateData.isActive = isActive;
  updateData.updatedAt = new Date();

  const [sub] = await db
    .update(subscriptionsTable)
    .set(updateData)
    .where(and(eq(subscriptionsTable.id, id), eq(subscriptionsTable.userId, userId)))
    .returning();
  if (!sub) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(sub);
});

router.delete("/:id", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  await db
    .delete(subscriptionsTable)
    .where(and(eq(subscriptionsTable.id, id), eq(subscriptionsTable.userId, userId)));
  res.status(204).send();
});

router.post("/:id/renew", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  const [existing] = await db
    .select()
    .from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.id, id), eq(subscriptionsTable.userId, userId)));
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const nextRenewalDate = computeNextRenewal(existing.nextRenewalDate, existing.billingCycle).toISOString().split("T")[0];
  await db.insert(paymentsTable).values({
    subscriptionId: id,
    userId,
    amount: existing.price,
    status: "success",
  });
  const [sub] = await db
    .update(subscriptionsTable)
    .set({ nextRenewalDate, updatedAt: new Date() })
    .where(eq(subscriptionsTable.id, id))
    .returning();
  res.json(sub);
});

router.post("/:id/usage", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  const today = new Date().toISOString().split("T")[0];
  const [sub] = await db
    .update(subscriptionsTable)
    .set({ lastUsedDate: today, isWasted: false, updatedAt: new Date() })
    .where(and(eq(subscriptionsTable.id, id), eq(subscriptionsTable.userId, userId)))
    .returning();
  if (!sub) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(sub);
});

export default router;
