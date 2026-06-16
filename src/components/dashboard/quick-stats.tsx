import { Card, CardContent } from "@/components/ui/card";
import { formatCalories, formatMacro, formatWeight } from "@/lib/utils";
import type { DashboardStats } from "@/types";

interface QuickStatsProps {
  stats: DashboardStats;
}

export function QuickStats({ stats }: QuickStatsProps) {
  const { sevenDayAvg, currentWeight, streak } = stats;

  const items = [
    {
      label: "7-Day Avg Calories",
      value: sevenDayAvg.calories > 0 ? formatCalories(sevenDayAvg.calories) : "—",
      valueColor: "text-green-600 dark:text-green-400",
      icon: "📈",
    },
    {
      label: "7-Day Avg Protein",
      value: sevenDayAvg.protein > 0 ? formatMacro(sevenDayAvg.protein) : "—",
      valueColor: "text-blue-600 dark:text-blue-400",
      icon: "🥩",
    },
    {
      label: "Current Weight",
      value: currentWeight
        ? formatWeight(currentWeight.weight, currentWeight.unit)
        : "Not logged",
      valueColor: "text-slate-900 dark:text-zinc-100",
      icon: "⚖️",
    },
    {
      label: "Logging Streak",
      value: streak > 0 ? `${streak} day${streak !== 1 ? "s" : ""}` : "Start today!",
      valueColor: streak > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-400 dark:text-zinc-500",
      icon: streak >= 7 ? "🔥" : streak > 0 ? "⚡" : "💫",
    },
  ];

  return (
    <Card>
      <CardContent className="py-5">
        <h3 className="font-semibold text-slate-900 dark:text-zinc-100 tracking-tight mb-4">
          Quick Stats
        </h3>
        <div className="space-y-1">
          {items.map((item, i) => (
            <div
              key={item.label}
              className={`flex items-center justify-between py-2.5 ${
                i < items.length - 1 ? "border-b border-slate-100 dark:border-zinc-800/60" : ""
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-base leading-none">{item.icon}</span>
                <span className="text-sm text-slate-500 dark:text-zinc-400">
                  {item.label}
                </span>
              </div>
              <span className={`text-sm font-bold tabular-nums ${item.valueColor}`}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
