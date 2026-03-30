import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { subscriptionsTable, usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { differenceInDays } from "date-fns";

const router: IRouter = Router();

function getUserId(req: any): string | null {
  return (req.session as any)?.userId || null;
}

function computeSavingsScore(subs: any[]): number {
  if (subs.length === 0) return 100;
  const activeSubs = subs.filter((s) => s.isActive);
  const wastedSubs = subs.filter((s) => s.isWasted);
  const yearlyUsed = subs.filter((s) => s.billingCycle === "monthly" && s.price > 10);
  const score = Math.max(
    0,
    100 -
      wastedSubs.length * 15 -
      Math.max(0, activeSubs.length - 5) * 5
  );
  return Math.min(100, score);
}

function generateInsights(subs: any[]): any[] {
  const insights: any[] = [];
  let idCounter = 1;

  const wastedSubs = subs.filter((s) => s.isActive && s.lastUsedDate && differenceInDays(new Date(), new Date(s.lastUsedDate)) > 7);
  for (const sub of wastedSubs) {
    const days = differenceInDays(new Date(), new Date(sub.lastUsedDate));
    insights.push({
      id: String(idCounter++),
      type: "warning",
      title: "Unused Subscription Detected",
      message: `You haven't used ${sub.name} in ${days} days. Consider cancelling to save ₹${parseFloat(sub.price).toFixed(0)}/month.`,
      savingsAmount: parseFloat(sub.price),
      subscriptionId: sub.id,
    });
  }

  const streamingSubs = subs.filter((s) => s.category === "streaming" && s.isActive);
  if (streamingSubs.length >= 3) {
    const total = streamingSubs.reduce((sum, s) => sum + parseFloat(s.price), 0);
    insights.push({
      id: String(idCounter++),
      type: "recommendation",
      title: "Overlapping Streaming Services",
      message: `You have ${streamingSubs.length} active streaming services (${streamingSubs.map((s) => s.name).join(", ")}) totaling ₹${total.toFixed(0)}/month. Consider keeping only 1-2.`,
      savingsAmount: total * 0.5,
      subscriptionId: null,
    });
  }

  const musicSubs = subs.filter((s) => s.category === "music" && s.isActive);
  if (musicSubs.length >= 2) {
    insights.push({
      id: String(idCounter++),
      type: "recommendation",
      title: "Multiple Music Services",
      message: `You're subscribed to ${musicSubs.length} music services. Consolidating to one could save you money.`,
      savingsAmount: musicSubs.slice(1).reduce((sum, s) => sum + parseFloat(s.price), 0),
      subscriptionId: null,
    });
  }

  const monthlySubs = subs.filter((s) => s.billingCycle === "monthly" && s.isActive && parseFloat(s.price) > 8);
  for (const sub of monthlySubs.slice(0, 2)) {
    const yearlySavings = parseFloat(sub.price) * 12 * 0.2;
    insights.push({
      id: String(idCounter++),
      type: "info",
      title: "Switch to Annual Plan",
      message: `Switching ${sub.name} to an annual plan could save you approximately ₹${yearlySavings.toFixed(0)}/year (20% discount).`,
      savingsAmount: yearlySavings / 12,
      subscriptionId: sub.id,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: String(idCounter++),
      type: "info",
      title: "Great Job!",
      message: "Your subscriptions look well-optimized. Keep tracking your usage to maintain this savings score.",
      savingsAmount: null,
      subscriptionId: null,
    });
  }

  return insights;
}

router.get("/insights", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const subs = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId));

  const insights = generateInsights(subs);
  const totalPotentialSavings = insights.reduce((sum, i) => sum + (i.savingsAmount || 0), 0);
  const savingsScore = computeSavingsScore(subs);
  const wastedSubscriptions = subs.filter((s) => s.isWasted).map((s) => s.id);

  await db.update(usersTable).set({ savingsScore }).where(eq(usersTable.id, userId));

  res.json({
    insights,
    totalPotentialSavings,
    savingsScore,
    wastedSubscriptions,
  });
});

router.post("/chat", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { message } = req.body;
  if (!message) {
    res.status(400).json({ error: "Message is required" });
    return;
  }

  const subs = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId));
  const activeSubs = subs.filter((s) => s.isActive);
  const totalMonthly = activeSubs.reduce((sum, s) => {
    if (s.billingCycle === "monthly") return sum + parseFloat(s.price);
    if (s.billingCycle === "yearly") return sum + parseFloat(s.price) / 12;
    if (s.billingCycle === "weekly") return sum + parseFloat(s.price) * 4.33;
    return sum;
  }, 0);
  const wastedSubs = subs.filter((s) => s.isWasted);

  const msgLower = message.toLowerCase();
  let response = "";
  let relevantSubscriptions: number[] = [];

  if (msgLower.includes("wast") || msgLower.includes("unused") || msgLower.includes("not using")) {
    if (wastedSubs.length === 0) {
      response = "Great news! You're actively using all your subscriptions. No wasted money detected. Keep it up!";
    } else {
      response = `You have ${wastedSubs.length} subscription(s) that appear wasted: ${wastedSubs.map((s) => s.name).join(", ")}. These haven't been used in over 7 days. Consider cancelling them to save ₹${wastedSubs.reduce((sum, s) => sum + parseFloat(s.price), 0).toFixed(0)}/month.`;
      relevantSubscriptions = wastedSubs.map((s) => s.id);
    }
  } else if (msgLower.includes("cancel") || msgLower.includes("which") || msgLower.includes("should i")) {
    const candidates = subs.filter((s) => s.isActive && s.isWasted);
    if (candidates.length > 0) {
      response = `Based on your usage, I recommend cancelling: ${candidates.map((s) => `${s.name} (₹${parseFloat(s.price).toFixed(0)}/month - unused)`).join(", ")}. This would save you ₹${candidates.reduce((sum, s) => sum + parseFloat(s.price), 0).toFixed(0)}/month!`;
      relevantSubscriptions = candidates.map((s) => s.id);
    } else {
      const expensive = [...activeSubs].sort((a, b) => parseFloat(b.price) - parseFloat(a.price)).slice(0, 2);
      response = `All your subscriptions seem active! If you're looking to cut costs, your most expensive ones are: ${expensive.map((s) => `${s.name} at ₹${parseFloat(s.price).toFixed(0)}/month`).join(" and ")}.`;
      relevantSubscriptions = expensive.map((s) => s.id);
    }
  } else if (msgLower.includes("spend") || msgLower.includes("cost") || msgLower.includes("money") || msgLower.includes("monthly")) {
    response = `Your current monthly subscription spend is ₹${totalMonthly.toFixed(0)}. That's ₹${(totalMonthly * 12).toFixed(0)} annually across ${activeSubs.length} active subscriptions. ${wastedSubs.length > 0 ? `You could save ₹${wastedSubs.reduce((sum, s) => sum + parseFloat(s.price), 0).toFixed(0)}/month by cancelling unused subscriptions.` : "Your spending looks well-optimized!"}`;
  } else if (msgLower.includes("save") || msgLower.includes("saving") || msgLower.includes("optimize")) {
    const insights = generateInsights(subs);
    const totalSavings = insights.reduce((sum, i) => sum + (i.savingsAmount || 0), 0);
    response = `I found ${insights.length} optimization opportunities that could save you ₹${totalSavings.toFixed(0)}/month: ${insights[0]?.message || "Your subscriptions look optimized!"}`;
  } else if (msgLower.includes("hello") || msgLower.includes("hi") || msgLower.includes("hey")) {
    response = `Hi there! I'm your SubSmart AI assistant. I can help you analyze your ${activeSubs.length} subscriptions, find unused ones, suggest savings, and optimize your spending of ₹${totalMonthly.toFixed(0)}/month. What would you like to know?`;
  } else {
    response = `You currently have ${activeSubs.length} active subscriptions costing ₹${totalMonthly.toFixed(0)}/month. ${wastedSubs.length > 0 ? `${wastedSubs.length} subscription(s) appear unused. ` : ""}Ask me about wasted subscriptions, spending analysis, or savings recommendations!`;
  }

  res.json({ response, relevantSubscriptions });
});

export default router;
