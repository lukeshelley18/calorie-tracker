import { Card, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatMacro, formatCalories, clampProgress } from "@/lib/utils";
import type { DashboardStats } from "@/types";

interface MacroProgressProps {
  stats: DashboardStats;
}

const macroConfig = [
  {
    key: "calories" as const,
    label: "Calories",
    unit: "kcal",
    color: "bg-green-500",
    dot: "bg-gradient-to-r from-green-400 to-emerald-500",
    text: "text-green-600 dark:text-green-400",
  },
  {
    key: "protein" as const,
    label: "Protein",
    unit: "g",
    color: "bg-blue-500",
    dot: "bg-gradient-to-r from-blue-400 to-indigo-500",
    text: "text-blue-600 dark:text-blue-400",
  },
  {
    key: "carbs" as const,
    label: "Carbs",
    unit: "g",
    color: "bg-amber-500",
    dot: "bg-gradient-to-r from-amber-400 to-orange-500",
    text: "text-amber-600 dark:text-amber-400",
  },
  {
    key: "fat" as const,
    label: "Fat",
    unit: "g",
    color: "bg-rose-500",
    dot: "bg-gradient-to-r from-rose-400 to-red-500",
    text: "text-rose-600 dark:text-rose-400",
  },
];

export function MacroProgress({ stats }: MacroProgressProps) {
  const { today, goals } = stats;

  const values = {
    calories: { current: today.calories, goal: goals.caloriesGoal },
    protein:  { current: today.protein,  goal: goals.proteinGoal },
    carbs:    { current: today.carbs,    goal: goals.carbsGoal },
    fat:      { current: today.fat,      goal: goals.fatGoal },
  };

  const format = (key: string, v: number) =>
    key === "calories" ? formatCalories(v) : formatMacro(v);

  return (
    <Card>
      <CardContent className="py-5 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 dark:text-zinc-100 tracking-tight">
            Daily Progress
          </h3>
          <span className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
            {new Date().toLocaleDateString("en-US", { weekday: "long" })}
          </span>
        </div>

        <div className="space-y-4">
          {macroConfig.map(({ key, label, unit, color, dot, text }) => {
            const { current, goal } = values[key];
            const pct = clampProgress(current, goal);
            const isOver = current > goal;

            return (
              <div key={key}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${dot}`} />
                    <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                      {label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold tabular-nums ${isOver ? "text-red-500" : text}`}>
                      {format(key, current)}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-zinc-600 tabular-nums">
                      / {format(key, goal)} {unit}
                    </span>
                    <span className={`text-[11px] font-semibold tabular-nums w-8 text-right ${isOver ? "text-red-500" : "text-slate-500 dark:text-zinc-500"}`}>
                      {Math.round(pct)}%
                    </span>
                  </div>
                </div>
                <ProgressBar value={pct} color={color} showOverflow size="md" />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
