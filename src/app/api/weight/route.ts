import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const CreateWeightSchema = z.object({
  weight: z.number().positive().max(1000),
  unit: z.string().default("lbs"),
  notes: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") ?? "30");

    const entries = await prisma.weightEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ entries });
  } catch {
    return NextResponse.json({ error: "Failed to fetch weight entries" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = CreateWeightSchema.parse(body);

    const entry = await prisma.weightEntry.create({ data });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to log weight" }, { status: 500 });
  }
}
