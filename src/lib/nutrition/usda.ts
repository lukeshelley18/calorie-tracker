import type { FoodMatch, NutritionData } from "@/types";

const USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1";

// USDA nutrient IDs we care about
const NUTRIENT_IDS = {
  CALORIES: 1008,
  PROTEIN: 1003,
  FAT: 1004,
  CARBS: 1005,
  FIBER: 1079,
  SUGAR: 2000,
};

interface USDAFoodNutrient {
  nutrientId: number;
  nutrientName: string;
  value: number;
  unitName: string;
}

interface USDASearchFood {
  fdcId: number;
  description: string;
  foodNutrients: USDAFoodNutrient[];
  score?: number;
  dataType?: string;
  brandOwner?: string;
}

interface USDASearchResponse {
  foods: USDASearchFood[];
  totalHits: number;
}

function extractNutrition(food: USDASearchFood, gramWeight: number): NutritionData {
  const perHundredG: Record<number, number> = {};
  for (const nutrient of food.foodNutrients) {
    perHundredG[nutrient.nutrientId] = nutrient.value ?? 0;
  }

  const multiplier = gramWeight / 100;

  return {
    calories: Math.round((perHundredG[NUTRIENT_IDS.CALORIES] ?? 0) * multiplier * 10) / 10,
    protein: Math.round((perHundredG[NUTRIENT_IDS.PROTEIN] ?? 0) * multiplier * 10) / 10,
    carbs: Math.round((perHundredG[NUTRIENT_IDS.CARBS] ?? 0) * multiplier * 10) / 10,
    fat: Math.round((perHundredG[NUTRIENT_IDS.FAT] ?? 0) * multiplier * 10) / 10,
    fiber: Math.round((perHundredG[NUTRIENT_IDS.FIBER] ?? 0) * multiplier * 10) / 10,
    sugar: Math.round((perHundredG[NUTRIENT_IDS.SUGAR] ?? 0) * multiplier * 10) / 10,
  };
}

function calculateConfidence(food: USDASearchFood, query: string): number {
  const desc = food.description.toLowerCase();
  const q = query.toLowerCase();

  // Foundation foods and SR Legacy are higher quality
  let baseScore = 0.6;
  if (food.dataType === "Foundation") baseScore = 0.9;
  else if (food.dataType === "SR Legacy") baseScore = 0.85;
  else if (food.dataType === "Survey (FNDDS)") baseScore = 0.8;

  // Check how well the description matches the query
  const queryWords = q.split(" ").filter((w) => w.length > 2);
  const matchedWords = queryWords.filter((w) => desc.includes(w));
  const wordMatchRatio = queryWords.length > 0 ? matchedWords.length / queryWords.length : 0.5;

  return Math.min(baseScore * wordMatchRatio + 0.1, 1.0);
}

export async function searchUSDA(
  query: string,
  gramWeight: number,
  maxResults = 5
): Promise<FoodMatch[]> {
  const apiKey = process.env.USDA_API_KEY || "DEMO_KEY";

  const params = new URLSearchParams({
    query,
    api_key: apiKey,
    pageSize: maxResults.toString(),
    dataType: "Foundation,SR Legacy,Survey (FNDDS)",
  });

  const response = await fetch(`${USDA_BASE_URL}/foods/search?${params}`, {
    next: { revalidate: 3600 }, // Cache for 1 hour at fetch level
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`USDA API error ${response.status}: ${text}`);
  }

  const data: USDASearchResponse = await response.json();

  if (!data.foods || data.foods.length === 0) return [];

  return data.foods.map((food) => ({
    fdcId: food.fdcId.toString(),
    description: food.description,
    nutrition: extractNutrition(food, gramWeight),
    confidenceScore: calculateConfidence(food, query),
    servingInfo: `${gramWeight}g serving`,
  }));
}

export async function getFoodByBarcode(barcode: string): Promise<FoodMatch | null> {
  // USDA doesn't have barcode lookup - handled by Open Food Facts
  // This is here for extensibility
  return null;
}
