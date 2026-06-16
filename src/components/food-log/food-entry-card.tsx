"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteFoodEntry } from "@/lib/actions";
import { formatCalories, formatMacro, formatTime } from "@/lib/utils";
import type { FoodEntry } from "@/types";

interface FoodEntryCardProps {
  entry: FoodEntry;
  showDate?: boolean;
}

const mealColors: Record<string, string> = {
  breakfast: "bg-amber-400",
  lunch:     "bg-green-400",
  dinner:    "bg-blue-400",
  snack:     "bg-purple-400",
};

const mealLabels: Record<string, string> = {
  breakfast: "Breakfast",
  lunch:     "Lunch",
  dinner:    "Dinner",
  snack:     "Snack",
};

export function FoodEntryCard({ entry, showDate }: FoodEntryCardProps) {
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    if (!confirm(`Delete "${entry.foodName}"?`)) return;
    setDeleting(true);
    await deleteFoodEntry(entry.id);
    router.refresh();
  };

  const mealDot = mealColors[entry.mealType ?? ""] ?? "bg-slate-300 dark:bg-zinc-600";
  const mealLabel = mealLabels[entry.mealType ?? ""] ?? null;
  const isAIEstimate = entry.confidenceScore < 0.5;

  return (
    <div
      className={`group flex items-center gap-3 px-4 py-3 rounded-xl transition-all hover:bg-slate-50 dark:hover:bg-zinc-800/50 ${
        deleting ? "opacity-40 pointer-events-none" : ""
      }`}
    >
      {/* Meal dot */}
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${mealDot}`} />

      {/* Food info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-1.5">
          <p className="text-sm font-semibold text-slate-800 dark:text-zinc-100 truncate">
            {entry.foodName}
          </p>
          {isAIEstimate && (
            <span className="text-[10px] text-amber-500 flex-shrink-0">~estimated</span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <span className="text-xs text-slate-400 dark:text-zinc-500">
            {entry.quantity} {entry.unit}
          </span>
          <span className="text-slate-200 dark:text-zinc-700 text-xs">·</span>
          <span className="text-xs text-slate-400 dark:text-zinc-500">
            {formatTime(entry.createdAt)}
          </span>
          {mealLabel && (
            <>
              <span className="text-slate-200 dark:text-zinc-700 text-xs">·</span>
              <span className="text-xs text-slate-400 dark:text-zinc-500">{mealLabel}</span>
            </>
          )}
        </div>
      </div>

      {/* Macros */}
      <div className="hidden sm:flex items-center gap-3 flex-shrink-0">
        <MacroChip label="P" value={formatMacro(entry.protein)} color="text-blue-500 dark:text-blue-400" />
        <MacroChip label="C" value={formatMacro(entry.carbs)} color="text-amber-500 dark:text-amber-400" />
        <MacroChip label="F" value={formatMacro(entry.fat)} color="text-rose-500 dark:text-rose-400" />
      </div>

      {/* Calories + delete */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <span className="text-sm font-bold text-slate-800 dark:text-zinc-100 tabular-nums">
          {formatCalories(entry.calories)}
          <span className="text-xs font-normal text-slate-400 dark:text-zinc-500 ml-0.5">kcal</span>
        </span>
        <button
          onClick={handleDelete}
          className="opacity-0 group-hover:opacity-100 ml-1 p-1 rounded-lg text-slate-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
          title="Delete"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function MacroChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="text-center">
      <p className={`text-xs font-semibold ${color} tabular-nums`}>{value}</p>
      <p className="text-[10px] text-slate-400 dark:text-zinc-600 font-medium">{label}</p>
    </div>
  );
}
