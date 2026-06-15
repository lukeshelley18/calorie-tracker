import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") ?? "json";
    const type = searchParams.get("type") ?? "food";

    if (type === "food") {
      const entries = await prisma.foodEntry.findMany({
        orderBy: { logDate: "desc" },
      });

      if (format === "csv") {
        const headers = [
          "Date",
          "Food Name",
          "Quantity",
          "Unit",
          "Calories",
          "Protein (g)",
          "Carbs (g)",
          "Fat (g)",
          "Fiber (g)",
          "Meal Type",
        ];

        const rows = entries.map((e) => [
          new Date(e.logDate).toISOString().split("T")[0],
          `"${e.foodName.replace(/"/g, '""')}"`,
          e.quantity,
          e.unit,
          Math.round(e.calories),
          Math.round(e.protein * 10) / 10,
          Math.round(e.carbs * 10) / 10,
          Math.round(e.fat * 10) / 10,
          e.fiber ? Math.round(e.fiber * 10) / 10 : "",
          e.mealType ?? "",
        ]);

        const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="food-log-${new Date().toISOString().split("T")[0]}.csv"`,
          },
        });
      }

      return NextResponse.json(entries, {
        headers: {
          "Content-Disposition": `attachment; filename="food-log-${new Date().toISOString().split("T")[0]}.json"`,
        },
      });
    }

    if (type === "weight") {
      const entries = await prisma.weightEntry.findMany({
        orderBy: { createdAt: "desc" },
      });

      if (format === "csv") {
        const headers = ["Date", "Weight", "Unit", "Notes"];
        const rows = entries.map((e) => [
          new Date(e.createdAt).toISOString().split("T")[0],
          e.weight,
          e.unit,
          e.notes ? `"${e.notes.replace(/"/g, '""')}"` : "",
        ]);
        const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="weight-log-${new Date().toISOString().split("T")[0]}.csv"`,
          },
        });
      }

      return NextResponse.json(entries, {
        headers: {
          "Content-Disposition": `attachment; filename="weight-log-${new Date().toISOString().split("T")[0]}.json"`,
        },
      });
    }

    if (type === "full") {
      const [foodEntries, weightEntries, goals] = await Promise.all([
        prisma.foodEntry.findMany({ orderBy: { logDate: "desc" } }),
        prisma.weightEntry.findMany({ orderBy: { createdAt: "desc" } }),
        prisma.dailyGoals.findFirst(),
      ]);

      const backup = {
        exportedAt: new Date().toISOString(),
        version: "1.0",
        foodEntries,
        weightEntries,
        goals,
      };

      return NextResponse.json(backup, {
        headers: {
          "Content-Disposition": `attachment; filename="caltrack-backup-${new Date().toISOString().split("T")[0]}.json"`,
        },
      });
    }

    return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
