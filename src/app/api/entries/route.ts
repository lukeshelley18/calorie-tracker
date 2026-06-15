import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const CreateEntrySchema = z.object({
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

const QuerySchema = z.object({
  date: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
  limit: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const params = QuerySchema.parse(Object.fromEntries(searchParams));

    let where: Record<string, unknown> = {};

    if (params.date) {
      const d = new Date(params.date);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      where.logDate = { gte: start, lte: end };
    } else if (params.startDate && params.endDate) {
      const start = new Date(params.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(params.endDate);
      end.setHours(23, 59, 59, 999);
      where.logDate = { gte: start, lte: end };
    }

    if (params.search) {
      where.foodName = { contains: params.search };
    }

    const entries = await prisma.foodEntry.findMany({
      where,
      orderBy: { logDate: "desc" },
      take: params.limit ? parseInt(params.limit) : 100,
    });

    return NextResponse.json({ entries });
  } catch (error) {
    console.error("Get entries error:", error);
    return NextResponse.json({ error: "Failed to fetch entries" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = CreateEntrySchema.parse(body);

    const entry = await prisma.foodEntry.create({
      data: {
        ...data,
        logDate: data.logDate ? new Date(data.logDate) : new Date(),
        confidenceScore: data.confidenceScore ?? 1.0,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: error.errors }, { status: 400 });
    }
    console.error("Create entry error:", error);
    return NextResponse.json({ error: "Failed to create entry" }, { status: 500 });
  }
}
