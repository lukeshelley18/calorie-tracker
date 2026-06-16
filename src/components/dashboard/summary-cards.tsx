import { formatCalories, formatMacro, clampProgress } from "@/lib/utils";
import type { DashboardStats } from "@/types";

interface SummaryCardsProps {
  stats: DashboardStats;
}

export function SummaryCards({ stats }: SummaryCardsProps) {
  const { today, goals } = stats;
  const remaining = Math.max(0, goals.caloriesGoal - today.calories);
  const percentUsed = clampProgress(today.calories, goals.caloriesGoal);
  const isOverGoal = today.calories > goals.caloriesGoal;

  const cards = [
    {
      label: "Calories",
      value: formatCalories(today.calories),
      sub: `of ${formatCalories(goals.caloriesGoal)}`,
      badge: `${Math.round(percentUsed)}%`,
      badgeColor: isOverGoal
        ? "bg-red-500/15 text-red-500 dark:bg-red-500/10 dark:text-red-400"
        : "bg-green-500/15 text-green-700 dark:bg-green-500/10 dark:text-green-400",
      gradient: "from-green-500/10 via-emerald-500/5 to-transparent dark:from-green-500/10 dark:via-emerald-500/5",
      iconBg: "bg-green-500/15 dark:bg-green-500/10",
      iconColor: "text-green-600 dark:text-green-400",
      valueColor: "text-green-700 dark:text-green-400",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
        </svg>
      ),
    },
    {
      label: "Remaining",
      value: formatCalories(remaining),
      sub: isOverGoal ? "over goal" : "left today",
      badge: isOverGoal ? "Over" : "Under",
      badgeColor: isOverGoal
        ? "bg-red-500/15 text-red-500 dark:bg-red-500/10 dark:text-red-400"
        : "bg-sky-500/15 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
      gradient: "from-sky-500/10 via-blue-500/5 to-transparent dark:from-sky-500/10 dark:via-blue-500/5",
      iconBg: "bg-sky-500/15 dark:bg-sky-500/10",
      iconColor: "text-sky-600 dark:text-sky-400",
      valueColor: isOverGoal ? "text-red-600 dark:text-red-400" : "text-sky-700 dark:text-sky-400",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    {
      label: "Protein",
      value: formatMacro(today.protein),
      sub: `of ${formatMacro(goals.proteinGoal)}`,
      badge: `${Math.round(clampProgress(today.protein, goals.proteinGoal))}%`,
      badgeColor: "bg-violet-500/15 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
      gradient: "from-violet-500/10 via-purple-500/5 to-transparent dark:from-violet-500/10 dark:via-purple-500/5",
      iconBg: "bg-violet-500/15 dark:bg-violet-500/10",
      iconColor: "text-violet-600 dark:text-violet-400",
      valueColor: "text-violet-700 dark:text-violet-400",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
    },
    {
      label: "Logged",
      value: today.entryCount.toString(),
      sub: today.entryCount === 1 ? "entry today" : "entries today",
      badge: today.entryCount > 0 ? "Active" : "Start!",
      badgeColor: today.entryCount > 0
        ? "bg-amber-500/15 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
        : "bg-zinc-500/15 text-zinc-600 dark:bg-zinc-500/10 dark:text-zinc-400",
      gradient: "from-amber-500/10 via-orange-500/5 to-transparent dark:from-amber-500/10 dark:via-orange-500/5",
      iconBg: "bg-amber-500/15 dark:bg-amber-500/10",
      iconColor: "text-amber-600 dark:text-amber-400",
      valueColor: "text-amber-700 dark:text-amber-400",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`relative overflow-hidden rounded-2xl border border-slate-200/60 dark:border-zinc-800/60 bg-gradient-to-br ${card.gradient} bg-white dark:bg-zinc-900/60 p-4 backdrop-blur-sm`}
        >
          <div className="flex items-start justify-between mb-3">
            <div className={`${card.iconBg} ${card.iconColor} w-9 h-9 rounded-xl flex items-center justify-center`}>
              {card.icon}
            </div>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${card.badgeColor}`}>
              {card.badge}
            </span>
          </div>
          <p className={`text-2xl font-bold tracking-tight ${card.valueColor}`}>
            {card.value}
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-500 mt-0.5">
            {card.label}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-zinc-600 mt-0.5">
            {card.sub}
          </p>
        </div>
      ))}
    </div>
  );
}
