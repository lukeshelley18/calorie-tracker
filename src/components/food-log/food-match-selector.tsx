"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCalories, formatMacro, getConfidenceLabel } from "@/lib/utils";
import type { FoodLookupResult, FoodMatch } from "@/types";

interface PendingFood {
  result: FoodLookupResult;
  selectedMatch: FoodMatch | null;
}

interface FoodMatchSelectorProps {
  pendingFoods: PendingFood[];
  onUpdate: (foods: PendingFood[]) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}

export function FoodMatchSelector({
  pendingFoods,
  onUpdate,
  onSave,
  onCancel,
  saving,
}: FoodMatchSelectorProps) {
  const handleSelect = (foodIdx: number, match: FoodMatch) => {
    const updated = pendingFoods.map((pf, i) =>
      i === foodIdx ? { ...pf, selectedMatch: match } : pf
    );
    onUpdate(updated);
  };

  const allSelected = pendingFoods.every((pf) => pf.selectedMatch !== null);

  return (
    <Card className="border-amber-200 dark:border-amber-800">
      <CardHeader className="bg-amber-50 dark:bg-amber-900/20 rounded-t-xl">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-amber-800 dark:text-amber-400">
              Confirm Food Matches
            </CardTitle>
            <p className="text-xs text-amber-600 dark:text-amber-500 mt-0.5">
              Select the best match for each food item
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 py-5">
        {pendingFoods.map((pending, foodIdx) => (
          <div key={foodIdx}>
            {/* Parsed food header */}
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {pending.result.parsedFood.quantity} {pending.result.parsedFood.unit}{" "}
                {pending.result.parsedFood.name}
              </span>
              <Badge
                variant={
                  pending.result.confidence === "high"
                    ? "success"
                    : pending.result.confidence === "medium"
                    ? "warning"
                    : "danger"
                }
              >
                {getConfidenceLabel(pending.result.bestMatch?.confidenceScore ?? 0)} confidence
              </Badge>
            </div>

            {/* Matches */}
            {pending.result.matches.length > 0 ? (
              <div className="space-y-2">
                {pending.result.matches.map((match) => (
                  <button
                    key={match.fdcId}
                    onClick={() => handleSelect(foodIdx, match)}
                    className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-colors ${
                      pending.selectedMatch?.fdcId === match.fdcId
                        ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">
                          {match.description}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {match.servingInfo}
                        </p>
                      </div>
                      {pending.selectedMatch?.fdcId === match.fdcId && (
                        <svg
                          className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>

                    {/* Nutrition summary */}
                    <div className="flex items-center gap-3 mt-2">
                      <NutritionPill
                        label="Cal"
                        value={formatCalories(match.nutrition.calories)}
                        color="text-green-600 dark:text-green-400"
                      />
                      <NutritionPill
                        label="P"
                        value={formatMacro(match.nutrition.protein)}
                        color="text-blue-600 dark:text-blue-400"
                      />
                      <NutritionPill
                        label="C"
                        value={formatMacro(match.nutrition.carbs)}
                        color="text-amber-600 dark:text-amber-400"
                      />
                      <NutritionPill
                        label="F"
                        value={formatMacro(match.nutrition.fat)}
                        color="text-red-600 dark:text-red-400"
                      />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 py-3 text-center">
                No matches found. This food will be skipped.
              </p>
            )}
          </div>
        ))}

        <div className="flex gap-3 pt-2">
          <Button
            onClick={onSave}
            loading={saving}
            disabled={!allSelected}
            className="flex-1"
          >
            Save {pendingFoods.filter((pf) => pf.selectedMatch).length} Food
            {pendingFoods.filter((pf) => pf.selectedMatch).length !== 1 ? "s" : ""}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function NutritionPill({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-gray-400 dark:text-gray-500">{label}:</span>
      <span className={`text-xs font-semibold ${color}`}>{value}</span>
    </div>
  );
}
