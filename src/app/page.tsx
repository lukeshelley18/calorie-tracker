import { getDashboardStats, getTodayEntries } from "@/lib/actions";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { MacroProgress } from "@/components/dashboard/macro-progress";
import { QuickStats } from "@/components/dashboard/quick-stats";
import { FoodInput } from "@/components/food-log/food-input";
import { FoodList } from "@/components/food-log/food-list";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, todayEntries] = await Promise.all([
    getDashboardStats(),
    getTodayEntries(),
  ]);

  const today = format(new Date(), "EEEE, MMMM d");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-0.5">{today}</p>
      </div>

      {/* AI Food Input - Most prominent feature */}
      <FoodInput />

      {/* Daily Summary Cards */}
      <SummaryCards stats={stats} />

      {/* Macro Progress Bars */}
      <MacroProgress stats={stats} />

      {/* Two-column layout: Today's log + Quick stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <FoodList
            entries={todayEntries}
            title="Today's Food Log"
            showDate={false}
            emptyMessage="No food logged today. Use the input above to get started!"
          />
        </div>
        <div>
          <QuickStats stats={stats} />
        </div>
      </div>
    </div>
  );
}
