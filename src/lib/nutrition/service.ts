import { prisma } from "@/lib/prisma";
import { searchUSDA } from "./usda";
import { searchOpenFoodFacts, lookupBarcode } from "./openfoodfacts";
import { estimateNutrition } from "@/lib/openai";
import { normalizeFoodKey } from "@/lib/utils";
import type { FoodMatch, FoodLookupResult, ParsedFood } from "@/types";

// Check the local cache first
async function checkCache(searchKey: string, gramWeight: number): Promise<FoodMatch | null> {
  const cached = await prisma.cachedFood.findUnique({
    where: { searchKey },
  });

  if (!cached) return null;

  const nutritionPer100g = JSON.parse(cached.nutritionData);
  const multiplier = gramWeight / 100;

  // Update usage stats
  await prisma.cachedFood.update({
    where: { searchKey },
    data: { lastUsed: new Date(), usageCount: { increment: 1 } },
  });

  return {
    fdcId: cached.fdcId ?? `cache_${cached.id}`,
    description: cached.foodName,
    nutrition: {
      calories: Math.round((nutritionPer100g.calories ?? 0) * multiplier * 10) / 10,
      protein: Math.round((nutritionPer100g.protein ?? 0) * multiplier * 10) / 10,
      carbs: Math.round((nutritionPer100g.carbs ?? 0) * multiplier * 10) / 10,
      fat: Math.round((nutritionPer100g.fat ?? 0) * multiplier * 10) / 10,
      fiber: Math.round((nutritionPer100g.fiber ?? 0) * multiplier * 10) / 10,
      sugar: Math.round((nutritionPer100g.sugar ?? 0) * multiplier * 10) / 10,
    },
    confidenceScore: 0.95, // Cached = previously confirmed data
    servingInfo: `${gramWeight}g serving`,
  };
}

// Save to local cache for future lookups
async function saveToCache(
  searchKey: string,
  match: FoodMatch,
  gramWeight: number
): Promise<void> {
  // Convert back to per-100g for storage
  const factor = 100 / gramWeight;
  const per100g = {
    calories: match.nutrition.calories * factor,
    protein: match.nutrition.protein * factor,
    carbs: match.nutrition.carbs * factor,
    fat: match.nutrition.fat * factor,
    fiber: (match.nutrition.fiber ?? 0) * factor,
    sugar: (match.nutrition.sugar ?? 0) * factor,
    per100g: true,
  };

  await prisma.cachedFood.upsert({
    where: { searchKey },
    update: { lastUsed: new Date(), usageCount: { increment: 1 } },
    create: {
      searchKey,
      fdcId: match.fdcId,
      foodName: match.description,
      nutritionData: JSON.stringify(per100g),
    },
  });
}

function determineConfidence(matches: FoodMatch[]): "high" | "medium" | "low" {
  if (matches.length === 0) return "low";
  const best = matches[0];
  if (best.confidenceScore >= 0.8) return "high";
  if (best.confidenceScore >= 0.5) return "medium";
  return "low";
}

export async function lookupFoodNutrition(
  parsedFood: ParsedFood
): Promise<FoodLookupResult> {
  const { name, gramWeight } = parsedFood;
  const searchKey = normalizeFoodKey(name);

  // 1. Check local cache
  const cached = await checkCache(searchKey, gramWeight);
  if (cached) {
    return {
      parsedFood,
      matches: [cached],
      bestMatch: cached,
      confidence: "high",
    };
  }

  // 2. Try USDA FoodData Central (most accurate for whole foods)
  let matches: FoodMatch[] = [];
  try {
    matches = await searchUSDA(name, gramWeight);
  } catch (error) {
    console.error("USDA lookup failed:", error);
  }

  // 3. If USDA returned poor results, try Open Food Facts (better for packaged foods)
  if (matches.length === 0 || matches[0].confidenceScore < 0.5) {
    try {
      const offMatches = await searchOpenFoodFacts(name, gramWeight);
      matches = [...matches, ...offMatches].sort(
        (a, b) => b.confidenceScore - a.confidenceScore
      );
    } catch (error) {
      console.error("Open Food Facts lookup failed:", error);
    }
  }

  // 4. If still no good match, fall back to GPT estimation
  if (matches.length === 0) {
    try {
      const estimated = await estimateNutrition(name, gramWeight);
      const estimatedMatch: FoodMatch = {
        fdcId: `gpt_estimated`,
        description: name,
        nutrition: estimated,
        confidenceScore: 0.5,
        servingInfo: `${gramWeight}g (AI estimated)`,
      };
      matches = [estimatedMatch];
    } catch (error) {
      console.error("GPT estimation failed:", error);
    }
  }

  const bestMatch = matches.length > 0 ? matches[0] : null;
  const confidence = determineConfidence(matches);

  // Cache high-confidence results for future use
  if (bestMatch && confidence === "high") {
    await saveToCache(searchKey, bestMatch, gramWeight).catch(console.error);
  }

  return {
    parsedFood,
    matches: matches.slice(0, 3), // Top 3 matches
    bestMatch,
    confidence,
  };
}

export async function lookupFoodByBarcode(barcode: string): Promise<FoodMatch | null> {
  return lookupBarcode(barcode);
}

// Track frequently used foods for autocomplete
export async function trackFoodUsage(foodName: string): Promise<void> {
  await prisma.frequentFood.upsert({
    where: { foodName },
    update: { count: { increment: 1 }, lastUsed: new Date() },
    create: { foodName, count: 1 },
  });
}

export async function getFrequentFoods(prefix?: string): Promise<string[]> {
  const where = prefix
    ? { foodName: { contains: prefix, mode: "insensitive" as const } }
    : {};

  const foods = await prisma.frequentFood.findMany({
    where,
    orderBy: [{ count: "desc" }, { lastUsed: "desc" }],
    take: 8,
  });

  return foods.map((f) => f.foodName);
}
