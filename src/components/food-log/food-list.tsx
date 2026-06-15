import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { FoodEntryCard } from "./food-entry-card";
import { formatCalories, formatMacro } from "@/lib/utils";
import type { FoodEntry } from "@/types";

interface FoodListProps {
  entries: FoodEntry[];
  title?: string;
  showDate?: boolean;
  emptyMessage?: string;
}

export function FoodList({
  entries,
  title = "Food Log",
  showDate = false,
  emptyMessage = "No food entries found.",
}: FoodListProps) {
  // Compute totals
  const totals = entries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
          </span>
        </div>
      </CardHeader>

      {entries.length === 0 ? (
        <CardContent>
          <div className="text-center py-8">
            <div className="text-4xl mb-2">🍽️</div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{emptyMessage}</p>
          </div>
        </CardContent>
      ) : (
        <>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {entries.map((entry) => (
              <FoodEntryCard key={entry.id} entry={entry} showDate={showDate} />
            ))}
          </div>

          {/* Totals footer */}
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 rounded-b-xl border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Total
              </span>
              <div className="flex items-center gap-4">
                <TotalPill
                  label="Cal"
                  value={formatCalories(totals.calories)}
                  color="text-green-600 dark:text-green-400"
                />
                <TotalPill
                  label="P"
                  value={formatMacro(totals.protein)}
                  color="text-blue-600 dark:text-blue-400"
                />
                <TotalPill
                  label="C"
                  value={formatMacro(totals.carbs)}
                  color="text-amber-600 dark:text-amber-400"
                />
                <TotalPill
                  label="F"
                  value={formatMacro(totals.fat)}
                  color="text-red-600 dark:text-red-400"
                />
              </div>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

function TotalPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-gray-400 dark:text-gray-500">{label}:</span>
      <span className={`text-xs font-bold ${color}`}>{value}</span>
    </div>
  );
}
