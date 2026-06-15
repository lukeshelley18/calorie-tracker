import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const GoalsSchema = z.object({
  caloriesGoal: z.number().positive().max(10000),
  proteinGoal: z.number().min(0).max(1000),
  carbsGoal: z.number().min(0).max(2000),
  fatGoal: z.number().min(0).max(1000),
  fiberGoal: z.number().min(0).max(200).optional(),
});

export async function GET() {
  try {
    const goals = await prisma.dailyGoals.findFirst({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ goals });
  } catch {
    return NextResponse.json({ error: "Failed to fetch goals" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const data = GoalsSchema.parse(body);

    const existing = await prisma.dailyGoals.findFirst();

    let goals;
    if (existing) {
      goals = await prisma.dailyGoals.update({
        where: { id: existing.id },
        data,
      });
    } else {
      goals = await prisma.dailyGoals.create({ data });
    }

    return NextResponse.json({ goals });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to save goals" }, { status: 500 });
  }
}
