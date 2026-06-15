"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { deleteFoodEntry } from "@/lib/actions";
import {
  formatCalories,
  formatMacro,
  formatTime,
  getConfidenceLabel,
} from "@/lib/utils";
import type { FoodEntry } from "@/types";

interface FoodEntryCardProps {
  entry: FoodEntry;
  showDate?: boolean;
}

export function FoodEntryCard({ entry, showDate }: FoodEntryCardProps) {
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    if (!confirm(`Delete "${entry.foodName}"?`)) return;
    setDeleting(true);
    await deleteFoodEntry(entry.id);
    router.refresh();
  };

  const confidenceLow = entry.confidenceScore < 0.5;

  return (
    <div
      className={`flex items-start gap-3 py-3 px-4 rounded-xl transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
        deleting ? "opacity-50 pointer-events-none" : ""
      }`}
    >
      {/* Meal type dot */}
      <div className="flex-shrink-0 mt-1">
        <MealDot mealType={entry.mealType} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {entry.foodName}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {entry.quantity} {entry.unit}
              {showDate
                ? ` · ${formatTime(entry.createdAt)}`
                : ` · ${formatTime(entry.createdAt)}`}
              {confidenceLow && (
                <span className="ml-1.5 text-yellow-500">⚠ AI estimate</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {formatCalories(entry.calories)} kcal
            </span>
            <button
              onClick={handleDelete}
              className="text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 p-1 rounded"
              title="Delete entry"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Macros row */}
        <div className="flex items-center gap-3 mt-1">
          <MacroTag label="P" value={formatMacro(entry.protein)} color="text-blue-600 dark:text-blue-400" />
          <MacroTag label="C" value={formatMacro(entry.carbs)} color="text-amber-600 dark:text-amber-400" />
          <MacroTag label="F" value={formatMacro(entry.fat)} color="text-red-600 dark:text-red-400" />
          {entry.fiber != null && entry.fiber > 0 && (
            <MacroTag label="Fiber" value={formatMacro(entry.fiber)} color="text-green-600 dark:text-green-400" />
          )}
          {entry.mealType && (
            <Badge variant="default" className="ml-auto capitalize">
              {entry.mealType}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}

function MacroTag({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-gray-400 dark:text-gray-500">{label}:</span>
      <span className={`text-xs font-medium ${color}`}>{value}</span>
    </div>
  );
}

function MealDot({ mealType }: { mealType?: string | null }) {
  const colors: Record<string, string> = {
    breakfast: "bg-yellow-400",
    lunch: "bg-green-400",
    dinner: "bg-blue-400",
    snack: "bg-purple-400",
  };
  return (
    <div
      className={`w-2.5 h-2.5 rounded-full ${colors[mealType ?? ""] ?? "bg-gray-300 dark:bg-gray-600"}`}
    />
  );
}
