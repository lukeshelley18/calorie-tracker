import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { ParsedFood } from "@/types";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const ParsedFoodSchema = z.object({
  foods: z.array(
    z.object({
      name: z.string(),
      quantity: z.number(),
      unit: z.string(),
      gramWeight: z.number(),
    })
  ),
});

const SYSTEM_PROMPT = `You are a nutrition expert and food parsing assistant.
The user will describe what they ate in natural language. Your job is to:
1. Identify each distinct food item
2. Extract the quantity and unit for each
3. Estimate the total gram weight for each item based on quantity and unit
4. Return structured JSON

Rules for gram weight estimation:
- 1 large egg = 50g
- 1 slice bacon = 20g
- 1 slice bread = 30g
- 1 medium banana = 118g
- 1 cup cooked rice = 186g
- 1 cup milk = 244g
- 1 tbsp = approximately 15g
- 1 tsp = approximately 5g
- 1 oz = 28.35g
- For foods given in grams/oz directly, use that value
- For restaurant items (Big Mac, etc), estimate typical serving size

Return ONLY valid JSON matching this schema:
{
  "foods": [
    {
      "name": "string (common food name)",
      "quantity": number,
      "unit": "string (whole/slice/cup/tbsp/oz/g/piece/etc)",
      "gramWeight": number (total grams for this serving)
    }
  ]
}`;

export async function parseFoodDescription(input: string): Promise<ParsedFood[]> {
  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: input }],
  });

  const block = response.content[0];
  if (block.type !== "text") throw new Error("Unexpected response type from Claude");

  // Extract JSON from response (Claude may wrap it in markdown fences)
  const raw = block.text.trim();
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON found in Claude response");

  const parsed = ParsedFoodSchema.parse(JSON.parse(jsonMatch[0]));

  return parsed.foods.map((f) => ({
    name: f.name,
    quantity: f.quantity,
    unit: f.unit,
    gramWeight: f.gramWeight,
  }));
}

// Estimate nutrition when USDA lookup fails (fallback using GPT)
export async function estimateNutrition(
  foodName: string,
  gramWeight: number
): Promise<{
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}> {
  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 150,
    system:
      "You are a nutrition database. Estimate nutritional values for foods. Return ONLY a JSON object with keys: calories, protein, carbs, fat, fiber (all numbers in grams, based on the exact gram weight provided). No markdown, no explanation — just the JSON object.",
    messages: [
      { role: "user", content: `Estimate nutrition for: ${gramWeight}g of ${foodName}` },
    ],
  });

  const block = response.content[0];
  if (block.type !== "text") throw new Error("Unexpected response from Claude");
  const jsonMatch = block.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON in Claude nutrition estimate");

  const data = JSON.parse(jsonMatch[0]);
  return {
    calories: Number(data.calories) || 0,
    protein: Number(data.protein) || 0,
    carbs: Number(data.carbs) || 0,
    fat: Number(data.fat) || 0,
    fiber: Number(data.fiber) || 0,
  };
}
