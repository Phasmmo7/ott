import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, subscriptionsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { addDays, subDays } from "date-fns";

const today = () => new Date().toISOString().split("T")[0];
const futureDate = (days: number) => addDays(new Date(), days).toISOString().split("T")[0];
const pastDate = (days: number) => subDays(new Date(), days).toISOString().split("T")[0];

async function seedDemoSubscriptions(userId: string) {
  const existing = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId));
  if (existing.length > 0) return;

  const demos = [
    { name: "Netflix", price: "649.00", billingCycle: "monthly", startDate: pastDate(45), nextRenewalDate: futureDate(5), autoRenew: true, category: "streaming", logoColor: "#E50914", isActive: true, lastUsedDate: pastDate(12), isWasted: true },
    { name: "Spotify", price: "119.00", billingCycle: "monthly", startDate: pastDate(90), nextRenewalDate: futureDate(15), autoRenew: true, category: "music", logoColor: "#1DB954", isActive: true, lastUsedDate: today(), isWasted: false },
    { name: "Amazon Prime", price: "299.00", billingCycle: "yearly", startDate: pastDate(180), nextRenewalDate: futureDate(185), autoRenew: true, category: "streaming", logoColor: "#FF9900", isActive: true, lastUsedDate: today(), isWasted: false },
    { name: "YouTube Premium", price: "189.00", billingCycle: "monthly", startDate: pastDate(30), nextRenewalDate: futureDate(0), autoRenew: true, category: "streaming", logoColor: "#FF0000", isActive: true, lastUsedDate: pastDate(8), isWasted: true },
    { name: "Apple Music", price: "99.00", billingCycle: "monthly", startDate: pastDate(60), nextRenewalDate: futureDate(22), autoRenew: false, category: "music", logoColor: "#FC3C44", isActive: true, lastUsedDate: pastDate(3), isWasted: false },
    { name: "Notion", price: "320.00", billingCycle: "monthly", startDate: pastDate(120), nextRenewalDate: futureDate(10), autoRenew: true, category: "productivity", logoColor: "#000000", isActive: true, lastUsedDate: today(), isWasted: false },
    { name: "Disney+ Hotstar", price: "299.00", billingCycle: "monthly", startDate: pastDate(20), nextRenewalDate: futureDate(10), autoRenew: true, category: "streaming", logoColor: "#113CCF", isActive: false, lastUsedDate: pastDate(20), isWasted: false },
  ];

  for (const demo of demos) {
    await db.insert(subscriptionsTable).values({ userId, ...demo });
  }
}

const router: IRouter = Router();

router.get("/me", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized", message: "Not logged in" });
    return;
  }

  let [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  const isNewUser = !user;

  if (!user) {
    const [newUser] = await db
      .insert(usersTable)
      .values({
        id: userId,
        name: (req.session as any)?.name || "User",
        email: (req.session as any)?.email || null,
        avatarUrl: (req.session as any)?.avatarUrl || null,
        savingsScore: 100,
      })
      .onConflictDoNothing()
      .returning();
    user = newUser;
  }

  if (!user) {
    res.status(500).json({ error: "Failed to get user" });
    return;
  }

  if (isNewUser) {
    await seedDemoSubscriptions(userId).catch(() => {});
  }

  res.json(user);
});

export default router;
