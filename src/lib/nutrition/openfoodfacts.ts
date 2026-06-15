import type { FoodMatch, NutritionData } from "@/types";

const OFF_BASE_URL = "https://world.openfoodfacts.org";

interface OFFProduct {
  product_name?: string;
  nutriments?: {
    "energy-kcal_100g"?: number;
    "energy-kcal"?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
    sugars_100g?: number;
  };
  serving_size?: string;
  serving_quantity?: number;
}

interface OFFBarcodeResponse {
  status: number;
  product?: OFFProduct;
}

interface OFFSearchResponse {
  products?: OFFProduct[];
  count?: number;
}

function extractNutritionFromOFF(product: OFFProduct, gramWeight: number): NutritionData {
  const n = product.nutriments ?? {};
  const multiplier = gramWeight / 100;

  return {
    calories: Math.round((n["energy-kcal_100g"] ?? n["energy-kcal"] ?? 0) * multiplier * 10) / 10,
    protein: Math.round((n["proteins_100g"] ?? 0) * multiplier * 10) / 10,
    carbs: Math.round((n["carbohydrates_100g"] ?? 0) * multiplier * 10) / 10,
    fat: Math.round((n["fat_100g"] ?? 0) * multiplier * 10) / 10,
    fiber: Math.round((n["fiber_100g"] ?? 0) * multiplier * 10) / 10,
    sugar: Math.round((n["sugars_100g"] ?? 0) * multiplier * 10) / 10,
  };
}

export async function lookupBarcode(barcode: string): Promise<FoodMatch | null> {
  try {
    const response = await fetch(
      `${OFF_BASE_URL}/api/v0/product/${barcode}.json`,
      { next: { revalidate: 86400 } } // Cache for 24h
    );

    if (!response.ok) return null;

    const data: OFFBarcodeResponse = await response.json();

    if (data.status !== 1 || !data.product) return null;

    const product = data.product;
    if (!product.product_name) return null;

    // Use serving size if available, else default to 100g
    const gramWeight = product.serving_quantity ?? 100;

    return {
      fdcId: `off_${barcode}`,
      description: product.product_name,
      nutrition: extractNutritionFromOFF(product, gramWeight),
      confidenceScore: 0.95, // Barcode scan = very high confidence
      servingInfo: product.serving_size ?? `${gramWeight}g`,
    };
  } catch {
    return null;
  }
}

export async function searchOpenFoodFacts(
  query: string,
  gramWeight: number
): Promise<FoodMatch[]> {
  try {
    const params = new URLSearchParams({
      search_terms: query,
      json: "1",
      page_size: "5",
      fields: "product_name,nutriments,serving_size,serving_quantity",
    });

    const response = await fetch(`${OFF_BASE_URL}/cgi/search.pl?${params}`, {
      next: { revalidate: 3600 },
    });

    if (!response.ok) return [];

    const data: OFFSearchResponse = await response.json();

    if (!data.products || data.products.length === 0) return [];

    return data.products
      .filter((p) => p.product_name && p.nutriments)
      .map((product) => ({
        fdcId: `off_${Math.random().toString(36).slice(2)}`,
        description: product.product_name!,
        nutrition: extractNutritionFromOFF(product, gramWeight),
        confidenceScore: 0.6,
        servingInfo: `${gramWeight}g serving`,
      }));
  } catch {
    return [];
  }
}
