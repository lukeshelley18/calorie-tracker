import { NextRequest, NextResponse } from "next/server";
import { parseFoodDescription } from "@/lib/openai";
import { lookupFoodNutrition } from "@/lib/nutrition/service";
import { z } from "zod";

const RequestSchema = z.object({
  input: z.string().min(1).max(500),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { input } = RequestSchema.parse(body);

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY is not configured. Please add it to .env.local" },
        { status: 503 }
      );
    }

    // Step 1: Parse natural language with Claude
    const parsedFoods = await parseFoodDescription(input);

    if (parsedFoods.length === 0) {
      return NextResponse.json({ error: "Could not identify any foods in your input" }, { status: 400 });
    }

    // Step 2: Look up nutrition for each food (in parallel)
    const lookupResults = await Promise.all(
      parsedFoods.map((food) => lookupFoodNutrition(food))
    );

    return NextResponse.json({ results: lookupResults });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input", details: error.errors }, { status: 400 });
    }
    console.error("Food parse error:", error);
    const message = error instanceof Error ? error.message : "Failed to parse food";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
