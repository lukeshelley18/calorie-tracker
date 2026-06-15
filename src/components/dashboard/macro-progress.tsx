import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatMacro, formatCalories, clampProgress, getMacroColor } from "@/lib/utils";
import type { DashboardStats } from "@/types";

interface MacroProgressProps {
  stats: DashboardStats;
}

export function MacroProgress({ stats }: MacroProgressProps) {
  const { today, goals } = stats;

  const macros = [
    {
      name: "Calories",
      current: today.calories,
      goal: goals.caloriesGoal,
      unit: "kcal",
      format: (v: number) => formatCalories(v),
      color: "bg-green-500",
    },
    {
      name: "Protein",
      current: today.protein,
      goal: goals.proteinGoal,
      unit: "g",
      format: (v: number) => formatMacro(v),
      color: getMacroColor("protein"),
    },
    {
      name: "Carbs",
      current: today.carbs,
      goal: goals.carbsGoal,
      unit: "g",
      format: (v: number) => formatMacro(v),
      color: getMacroColor("carbs"),
    },
    {
      name: "Fat",
      current: today.fat,
      goal: goals.fatGoal,
      unit: "g",
      format: (v: number) => formatMacro(v),
      color: getMacroColor("fat"),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {macros.map((macro) => {
          const pct = clampProgress(macro.current, macro.goal);
          const isOver = macro.current > macro.goal;

          return (
            <div key={macro.name}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {macro.name}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isOver
                        ? "text-red-600 dark:text-red-400"
                        : "text-gray-900 dark:text-white"
                    }`}
                  >
                    {macro.format(macro.current)}
                  </span>
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    / {macro.format(macro.goal)}
                  </span>
                  <span className="text-xs text-gray-400 dark:text-gray-500 w-9 text-right">
                    {Math.round(pct)}%
                  </span>
                </div>
              </div>
              <ProgressBar value={pct} color={macro.color} showOverflow />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
