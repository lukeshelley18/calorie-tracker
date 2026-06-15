"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { deleteWeightEntry } from "@/lib/actions";
import { formatDate, formatWeight } from "@/lib/utils";
import type { WeightEntry } from "@/types";

interface WeightListProps {
  entries: WeightEntry[];
}

export function WeightList({ entries }: WeightListProps) {
  const router = useRouter();

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this weight entry?")) return;
    await deleteWeightEntry(id);
    router.refresh();
  };

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <div className="text-4xl mb-2">⚖️</div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No weight entries yet. Log your first weigh-in above!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weight History</CardTitle>
      </CardHeader>
      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        {entries.map((entry, i) => {
          const prev = entries[i + 1];
          const change = prev ? entry.weight - prev.weight : null;

          return (
            <div
              key={entry.id}
              className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            >
              <div>
                <span className="text-base font-semibold text-gray-900 dark:text-white">
                  {formatWeight(entry.weight, entry.unit)}
                </span>
                {change !== null && (
                  <span
                    className={`ml-2 text-xs font-medium ${
                      change < 0
                        ? "text-green-600 dark:text-green-400"
                        : change > 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-gray-400"
                    }`}
                  >
                    {change > 0 ? "+" : ""}
                    {Math.round(change * 10) / 10} {entry.unit}
                  </span>
                )}
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  {formatDate(entry.createdAt)}
                  {entry.notes && ` · ${entry.notes}`}
                </p>
              </div>

              <button
                onClick={() => handleDelete(entry.id)}
                className="text-gray-300 dark:text-gray-600 hover:text-red-500 p-1 rounded"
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
          );
        })}
      </div>
    </Card>
  );
}
