"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { trackFoodUsage } from "@/lib/nutrition/service";
import { z } from "zod";
import { getTodayRange, toDateString } from "@/lib/utils";
import type { FoodEntry, WeightEntry, DailyGoals, DashboardStats } from "@/types";

// ─── Food Entry Actions ────────────────────────────────────────────────────────

const CreateFoodEntrySchema = z.object({
  foodName: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.string().min(1),
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
  fiber: z.number().min(0).optional(),
  sugar: z.number().min(0).optional(),
  confidenceScore: z.number().min(0).max(1).optional(),
  mealType: z.string().optional(),
  fdcId: z.string().optional(),
  rawInput: z.string().optional(),
  logDate: z.string().optional(),
});

export async function createFoodEntry(
  data: z.infer<typeof CreateFoodEntrySchema>
): Promise<{ success: boolean; entry?: FoodEntry; error?: string }> {
  try {
    const validated = CreateFoodEntrySchema.parse(data);
    const logDate = validated.logDate ? new Date(validated.logDate) : new Date();

    const entry = await prisma.foodEntry.create({
      data: {
        ...validated,
        logDate,
        confidenceScore: validated.confidenceScore ?? 1.0,
      },
    });

    await trackFoodUsage(validated.foodName).catch(() => {});
    revalidatePath("/");
    revalidatePath("/log");

    return { success: true, entry: entry as FoodEntry };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create entry";
    return { success: false, error: message };
  }
}

export async function deleteFoodEntry(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await prisma.foodEntry.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/log");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete entry" };
  }
}

export async function updateFoodEntry(
  id: string,
  data: Partial<z.infer<typeof CreateFoodEntrySchema>>
): Promise<{ success: boolean; error?: string }> {
  try {
    await prisma.foodEntry.update({
      where: { id },
      data: {
        ...data,
        logDate: data.logDate ? new Date(data.logDate) : undefined,
      },
    });
    revalidatePath("/");
    revalidatePath("/log");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update entry" };
  }
}

export async function getTodayEntries(): Promise<FoodEntry[]> {
  const { start, end } = getTodayRange();
  const entries = await prisma.foodEntry.findMany({
    where: { logDate: { gte: start, lte: end } },
    orderBy: { createdAt: "asc" },
  });
  return entries as FoodEntry[];
}

export async function getEntriesByDate(date: string): Promise<FoodEntry[]> {
  const d = new Date(date);
  const start = new Date(d);
  start.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);

  const entries = await prisma.foodEntry.findMany({
    where: { logDate: { gte: start, lte: end } },
    orderBy: { createdAt: "asc" },
  });
  return entries as FoodEntry[];
}

export async function getEntriesDateRange(
  startDate: string,
  endDate: string
): Promise<FoodEntry[]> {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const entries = await prisma.foodEntry.findMany({
    where: { logDate: { gte: start, lte: end } },
    orderBy: { logDate: "asc" },
  });
  return entries as FoodEntry[];
}

// ─── Weight Entry Actions ──────────────────────────────────────────────────────

export async function createWeightEntry(
  weight: number,
  unit = "lbs",
  notes?: string
): Promise<{ success: boolean; entry?: WeightEntry; error?: string }> {
  try {
    const entry = await prisma.weightEntry.create({
      data: { weight, unit, notes },
    });
    revalidatePath("/");
    revalidatePath("/weight");
    return { success: true, entry: entry as WeightEntry };
  } catch {
    return { success: false, error: "Failed to log weight" };
  }
}

export async function deleteWeightEntry(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await prisma.weightEntry.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/weight");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete weight entry" };
  }
}

export async function getWeightEntries(limit = 30): Promise<WeightEntry[]> {
  const entries = await prisma.weightEntry.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return entries as WeightEntry[];
}

// ─── Goals Actions ─────────────────────────────────────────────────────────────

export async function getGoals(): Promise<DailyGoals | null> {
  const goals = await prisma.dailyGoals.findFirst({
    orderBy: { createdAt: "desc" },
  });
  return goals as DailyGoals | null;
}

export async function upsertGoals(
  data: Partial<Omit<DailyGoals, "id" | "createdAt" | "updatedAt">>
): Promise<{ success: boolean; error?: string }> {
  try {
    const existing = await prisma.dailyGoals.findFirst();

    if (existing) {
      await prisma.dailyGoals.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await prisma.dailyGoals.create({
        data: {
          caloriesGoal: data.caloriesGoal ?? 2000,
          proteinGoal: data.proteinGoal ?? 150,
          carbsGoal: data.carbsGoal ?? 250,
          fatGoal: data.fatGoal ?? 70,
          fiberGoal: data.fiberGoal ?? 25,
        },
      });
    }

    revalidatePath("/");
    revalidatePath("/goals");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to save goals" };
  }
}

// ─── Dashboard Stats ────────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {
  const { start: todayStart, end: todayEnd } = getTodayRange();

  const [todayEntries, goals, recentEntries, weightEntries] = await Promise.all([
    prisma.foodEntry.findMany({
      where: { logDate: { gte: todayStart, lte: todayEnd } },
    }),
    prisma.dailyGoals.findFirst({ orderBy: { createdAt: "desc" } }),
    prisma.foodEntry.findMany({
      where: { logDate: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      orderBy: { logDate: "asc" },
    }),
    prisma.weightEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: 1,
    }),
  ]);

  // Today totals
  const todayTotals = todayEntries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
      fiber: (acc.fiber ?? 0) + (e.fiber ?? 0),
      sugar: (acc.sugar ?? 0) + (e.sugar ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 }
  );

  // 7-day average by day
  const dayMap: Record<string, { cal: number; p: number; c: number; f: number; count: number }> = {};
  for (const entry of recentEntries) {
    const key = toDateString(entry.logDate);
    if (!dayMap[key]) dayMap[key] = { cal: 0, p: 0, c: 0, f: 0, count: 0 };
    dayMap[key].cal += entry.calories;
    dayMap[key].p += entry.protein;
    dayMap[key].c += entry.carbs;
    dayMap[key].f += entry.fat;
    dayMap[key].count++;
  }

  const days = Object.values(dayMap);
  const sevenDayAvg =
    days.length > 0
      ? {
          calories: days.reduce((s, d) => s + d.cal, 0) / days.length,
          protein: days.reduce((s, d) => s + d.p, 0) / days.length,
          carbs: days.reduce((s, d) => s + d.c, 0) / days.length,
          fat: days.reduce((s, d) => s + d.f, 0) / days.length,
        }
      : { calories: 0, protein: 0, carbs: 0, fat: 0 };

  // Streak: consecutive days with at least 1 entry
  let streak = 0;
  const today = toDateString(new Date());
  const allDays = new Set(
    (
      await prisma.foodEntry.findMany({
        select: { logDate: true },
        orderBy: { logDate: "desc" },
        distinct: ["logDate"],
      })
    ).map((e) => toDateString(e.logDate))
  );

  let checkDate = new Date();
  while (true) {
    const key = toDateString(checkDate);
    if (!allDays.has(key) && key !== today) break;
    if (allDays.has(key)) streak++;
    checkDate.setDate(checkDate.getDate() - 1);
    if (streak > 365) break;
  }

  const defaultGoals: DailyGoals = {
    id: "default",
    caloriesGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 70,
    fiberGoal: 25,
    updatedAt: new Date(),
    createdAt: new Date(),
  };

  return {
    today: {
      ...todayTotals,
      date: today,
      entryCount: todayEntries.length,
    },
    goals: (goals as DailyGoals) ?? defaultGoals,
    sevenDayAvg,
    currentWeight: (weightEntries[0] as WeightEntry) ?? null,
    streak,
  };
}
