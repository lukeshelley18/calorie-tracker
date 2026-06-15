import { Card, CardContent } from "@/components/ui/card";
import { formatCalories, formatMacro, clampProgress } from "@/lib/utils";
import type { DashboardStats } from "@/types";

interface SummaryCardsProps {
  stats: DashboardStats;
}

export function SummaryCards({ stats }: SummaryCardsProps) {
  const { today, goals } = stats;
  const remaining = Math.max(0, goals.caloriesGoal - today.calories);
  const percentUsed = clampProgress(today.calories, goals.caloriesGoal);

  const cards = [
    {
      label: "Calories Today",
      value: formatCalories(today.calories),
      sub: `of ${formatCalories(goals.caloriesGoal)} goal`,
      color: "text-green-600 dark:text-green-400",
      bg: "from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20",
      icon: "🔥",
    },
    {
      label: "Remaining",
      value: formatCalories(remaining),
      sub: `${Math.round(percentUsed)}% consumed`,
      color: remaining > 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400",
      bg: "from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20",
      icon: "📊",
    },
    {
      label: "Protein",
      value: formatMacro(today.protein),
      sub: `of ${formatMacro(goals.proteinGoal)} goal`,
      color: "text-purple-600 dark:text-purple-400",
      bg: "from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20",
      icon: "💪",
    },
    {
      label: "Entries Today",
      value: today.entryCount.toString(),
      sub: today.entryCount === 1 ? "food logged" : "foods logged",
      color: "text-amber-600 dark:text-amber-400",
      bg: "from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20",
      icon: "📝",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <Card key={card.label} className={`bg-gradient-to-br ${card.bg} border-0`}>
          <CardContent className="py-4">
            <div className="text-2xl mb-1">{card.icon}</div>
            <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5">
              {card.label}
            </div>
            <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{card.sub}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
