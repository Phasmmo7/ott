import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { paymentsTable, subscriptionsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { addMonths, addYears, addWeeks } from "date-fns";

const router: IRouter = Router();

function getUserId(req: any): string | null {
  return (req.session as any)?.userId || null;
}

function computeNextRenewal(currentRenewal: string, billingCycle: string): string {
  const date = new Date(currentRenewal);
  let next: Date;
  if (billingCycle === "monthly") next = addMonths(date, 1);
  else if (billingCycle === "yearly") next = addYears(date, 1);
  else if (billingCycle === "weekly") next = addWeeks(date, 1);
  else next = addMonths(date, 1);
  return next.toISOString().split("T")[0];
}

router.get("/", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const payments = await db
    .select({
      id: paymentsTable.id,
      subscriptionId: paymentsTable.subscriptionId,
      userId: paymentsTable.userId,
      amount: paymentsTable.amount,
      paidAt: paymentsTable.paidAt,
      status: paymentsTable.status,
      subscriptionName: subscriptionsTable.name,
      subscriptionLogoColor: subscriptionsTable.logoColor,
    })
    .from(paymentsTable)
    .leftJoin(subscriptionsTable, eq(paymentsTable.subscriptionId, subscriptionsTable.id))
    .where(eq(paymentsTable.userId, userId))
    .orderBy(desc(paymentsTable.paidAt))
    .limit(50);

  res.json(payments.map(p => ({
    ...p,
    amount: parseFloat(p.amount as any),
  })));
});

router.post("/pay", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { subscriptionId } = req.body;
  if (!subscriptionId) {
    res.status(400).json({ error: "subscriptionId is required" });
    return;
  }

  const [sub] = await db
    .select()
    .from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.id, subscriptionId), eq(subscriptionsTable.userId, userId)));

  if (!sub) {
    res.status(404).json({ error: "Subscription not found" });
    return;
  }

  // Record payment
  const [payment] = await db
    .insert(paymentsTable)
    .values({
      subscriptionId,
      userId,
      amount: sub.price,
      status: "success",
      paidAt: new Date(),
    })
    .returning();

  // Update next renewal date
  const nextRenewalDate = computeNextRenewal(sub.nextRenewalDate, sub.billingCycle);
  const [updatedSub] = await db
    .update(subscriptionsTable)
    .set({ nextRenewalDate, isActive: true, updatedAt: new Date() })
    .where(eq(subscriptionsTable.id, subscriptionId))
    .returning();

  res.json({
    success: true,
    message: `Payment of ₹${parseFloat(sub.price as any).toFixed(2)} successful for ${sub.name}`,
    payment: { ...payment, amount: parseFloat(payment.amount as any), subscriptionName: sub.name, subscriptionLogoColor: sub.logoColor },
    subscription: updatedSub,
  });
});

export default router;
