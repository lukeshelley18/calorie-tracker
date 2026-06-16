import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const RequestSchema = z.object({
  image: z.string().min(1),          // base64 encoded image
  mimeType: z.string().default("image/jpeg"),
  followUpAnswer: z.string().optional(), // user's answer to AI's question
  previousContext: z.string().optional(), // stringified previous analysis
});

const ANALYZE_PROMPT = `You are an expert nutritionist analyzing a food photo.

Your task: identify all food items visible and estimate calories and macros.

Rules:
1. If you can clearly identify the foods and estimate portions with reasonable confidence, return structured food data.
2. If you need clarification (unclear portion size, can't identify an item, multiple possible interpretations), ask ONE specific, short question.
3. Be practical - make your best estimate rather than asking unnecessary questions.

Return JSON in EXACTLY one of these two formats:

Format A - When you have enough info:
{
  "type": "foods",
  "description": "Brief description of what you see",
  "foods": [
    {
      "name": "Food name",
      "quantity": 1,
      "unit": "serving/piece/cup/g/etc",
      "gramWeight": 150,
      "calories": 250,
      "protein": 20,
      "carbs": 15,
      "fat": 10,
      "fiber": 2
    }
  ]
}

Format B - When you need clarification:
{
  "type": "question",
  "description": "I can see [what you see]...",
  "question": "Your single specific question here"
}`;

const FOLLOWUP_PROMPT = (context: string, answer: string) =>
  `Previous analysis: ${context}

User answered your question: "${answer}"

Now provide the final nutritional breakdown. Return Format A JSON only:
{
  "type": "foods",
  "description": "...",
  "foods": [{ "name": "...", "quantity": 1, "unit": "...", "gramWeight": 100, "calories": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0 }]
}`;

export async function POST(req: NextRequest) {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 503 });
    }

    const body = await req.json();
    const { image, mimeType, followUpAnswer, previousContext } = RequestSchema.parse(body);

    let messages: Anthropic.MessageParam[];

    if (followUpAnswer && previousContext) {
      // Second call: user answered the follow-up question
      messages = [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType as "image/jpeg" | "image/png" | "image/webp",
                data: image,
              },
            },
            {
              type: "text",
              text: FOLLOWUP_PROMPT(previousContext, followUpAnswer),
            },
          ],
        },
      ];
    } else {
      // First call: initial image analysis
      messages = [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType as "image/jpeg" | "image/png" | "image/webp",
                data: image,
              },
            },
            {
              type: "text",
              text: ANALYZE_PROMPT,
            },
          ],
        },
      ];
    }

    const response = await client.messages.create({
      model: "claude-opus-4-5-20251101",
      max_tokens: 1024,
      messages,
    });

    const block = response.content[0];
    if (block.type !== "text") {
      throw new Error("Unexpected response from Claude");
    }

    // Extract JSON from response
    const jsonMatch = block.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Could not parse AI response");
    }

    const result = JSON.parse(jsonMatch[0]);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    console.error("Photo analysis error:", error);
    const message = error instanceof Error ? error.message : "Photo analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
