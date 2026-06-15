import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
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
      icon: "📈",
    },
    {
      label: "7-Day Avg Protein",
      value: sevenDayAvg.protein > 0 ? formatMacro(sevenDayAvg.protein) : "—",
      icon: "🥩",
    },
    {
      label: "Current Weight",
      value: currentWeight
        ? formatWeight(currentWeight.weight, currentWeight.unit)
        : "Not logged",
      icon: "⚖️",
    },
    {
      label: "Logging Streak",
      value: streak > 0 ? `${streak} day${streak !== 1 ? "s" : ""}` : "Start today!",
      icon: "🔥",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Stats</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800 last:border-0"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">{item.icon}</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
            </div>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {item.value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
