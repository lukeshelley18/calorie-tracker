import { NextRequest, NextResponse } from "next/server";
import { searchUSDA } from "@/lib/nutrition/usda";
import { lookupBarcode } from "@/lib/nutrition/openfoodfacts";
import { getFrequentFoods } from "@/lib/nutrition/service";
import { z } from "zod";

const SearchSchema = z.object({
  query: z.string().min(1).max(200),
  gramWeight: z.number().positive().optional().default(100),
});

const BarcodeSchema = z.object({
  barcode: z.string().min(1).max(30),
});

const SuggestSchema = z.object({
  prefix: z.string().min(1).max(100),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Barcode lookup
    if (searchParams.has("barcode")) {
      const { barcode } = BarcodeSchema.parse({ barcode: searchParams.get("barcode") });
      const result = await lookupBarcode(barcode);
      if (!result) {
        return NextResponse.json({ error: "Product not found for this barcode" }, { status: 404 });
      }
      return NextResponse.json({ result });
    }

    // Autocomplete suggestions
    if (searchParams.has("suggest")) {
      const { prefix } = SuggestSchema.parse({ prefix: searchParams.get("suggest") });
      const suggestions = await getFrequentFoods(prefix);
      return NextResponse.json({ suggestions });
    }

    // Regular food search
    const { query, gramWeight } = SearchSchema.parse({
      query: searchParams.get("query"),
      gramWeight: searchParams.get("gramWeight")
        ? Number(searchParams.get("gramWeight"))
        : 100,
    });

    const matches = await searchUSDA(query, gramWeight, 5);
    return NextResponse.json({ matches });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid parameters", details: error.errors }, { status: 400 });
    }
    console.error("Food search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
