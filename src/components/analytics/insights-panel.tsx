import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatCalories, formatMacro } from "@/lib/utils";
import type { AnalyticsDataPoint, DailyGoals } from "@/types";

interface InsightsPanelProps {
  data: AnalyticsDataPoint[];
  goals: DailyGoals | null;
}

export function InsightsPanel({ data, goals }: InsightsPanelProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-400">Start logging food to unlock insights.</p>
        </CardContent>
      </Card>
    );
  }

  const avgCalories = data.reduce((s, d) => s + d.calories, 0) / data.length;
  const avgProtein = data.reduce((s, d) => s + d.protein, 0) / data.length;
  const avgCarbs = data.reduce((s, d) => s + d.carbs, 0) / data.length;
  const avgFat = data.reduce((s, d) => s + d.fat, 0) / data.length;

  const maxDay = data.reduce((a, b) => (a.calories > b.calories ? a : b));
  const minDay = data.reduce((a, b) => (a.calories < b.calories ? a : b));

  const daysOverGoal = goals
    ? data.filter((d) => d.calories > goals.caloriesGoal).length
    : 0;

  const daysOnTrack = goals
    ? data.filter(
        (d) =>
          d.calories <= goals.caloriesGoal &&
          d.calories >= goals.caloriesGoal * 0.7
      ).length
    : 0;

  const insights = [
    {
      label: "Avg Daily Calories",
      value: formatCalories(avgCalories),
      sub: goals
        ? `Goal: ${formatCalories(goals.caloriesGoal)}`
        : undefined,
      icon: "🔥",
      color:
        goals && avgCalories > goals.caloriesGoal
          ? "text-red-600 dark:text-red-400"
          : "text-green-600 dark:text-green-400",
    },
    {
      label: "Avg Protein",
      value: formatMacro(avgProtein),
      sub: goals ? `Goal: ${formatMacro(goals.proteinGoal)}` : undefined,
      icon: "💪",
      color:
        goals && avgProtein < goals.proteinGoal
          ? "text-red-600 dark:text-red-400"
          : "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Highest Calorie Day",
      value: formatCalories(maxDay.calories),
      sub: maxDay.date,
      icon: "📈",
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Lowest Calorie Day",
      value: formatCalories(minDay.calories),
      sub: minDay.date,
      icon: "📉",
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Days Over Goal",
      value: daysOverGoal.toString(),
      sub: `out of ${data.length} days tracked`,
      icon: "⚠️",
      color: daysOverGoal > data.length / 2
        ? "text-red-600 dark:text-red-400"
        : "text-green-600 dark:text-green-400",
    },
    {
      label: "Days On Track",
      value: daysOnTrack.toString(),
      sub: `${Math.round((daysOnTrack / data.length) * 100)}% hit rate`,
      icon: "✅",
      color: "text-green-600 dark:text-green-400",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>30-Day Insights</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {insights.map((item) => (
            <div
              key={item.label}
              className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4"
            >
              <div className="text-xl mb-1">{item.icon}</div>
              <div className={`text-xl font-bold ${item.color}`}>{item.value}</div>
              <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mt-0.5">
                {item.label}
              </div>
              {item.sub && (
                <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  {item.sub}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
