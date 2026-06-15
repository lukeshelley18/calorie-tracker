import { getEntriesDateRange, getGoals, getWeightEntries } from "@/lib/actions";
import { CalorieChart } from "@/components/analytics/calorie-chart";
import { MacroChart } from "@/components/analytics/macro-chart";
import { WeightChart } from "@/components/analytics/weight-chart";
import { InsightsPanel } from "@/components/analytics/insights-panel";
import { subDays } from "date-fns";
import type { AnalyticsDataPoint } from "@/types";
import { toDateString } from "@/lib/utils";

export const dynamic = "force-dynamic";

function buildAnalyticsData(
  entries: Awaited<ReturnType<typeof getEntriesDateRange>>
): AnalyticsDataPoint[] {
  const byDay: Record<string, AnalyticsDataPoint> = {};

  for (const entry of entries) {
    const date = toDateString(entry.logDate);
    if (!byDay[date]) {
      byDay[date] = { date, calories: 0, protein: 0, carbs: 0, fat: 0 };
    }
    byDay[date].calories += entry.calories;
    byDay[date].protein += entry.protein;
    byDay[date].carbs += entry.carbs;
    byDay[date].fat += entry.fat;
  }

  // Round all values
  return Object.values(byDay)
    .map((d) => ({
      ...d,
      calories: Math.round(d.calories),
      protein: Math.round(d.protein * 10) / 10,
      carbs: Math.round(d.carbs * 10) / 10,
      fat: Math.round(d.fat * 10) / 10,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export default async function AnalyticsPage() {
  const endDate = toDateString(new Date());
  const startDate = toDateString(subDays(new Date(), 29));

  const [entries, goals, weightEntries] = await Promise.all([
    getEntriesDateRange(startDate, endDate),
    getGoals(),
    getWeightEntries(30),
  ]);

  const analyticsData = buildAnalyticsData(entries);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-0.5">
          Trends and insights for the last 30 days
        </p>
      </div>

      <InsightsPanel data={analyticsData} goals={goals} />

      <CalorieChart data={analyticsData} calorieGoal={goals?.caloriesGoal ?? 2000} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MacroChart data={analyticsData} goals={goals} />
        <WeightChart entries={weightEntries} />
      </div>
    </div>
  );
}
