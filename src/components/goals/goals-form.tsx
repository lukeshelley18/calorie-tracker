"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { upsertGoals } from "@/lib/actions";
import type { DailyGoals } from "@/types";

interface GoalsFormProps {
  goals: DailyGoals | null;
}

const PRESETS = [
  { label: "Weight Loss", values: { caloriesGoal: 1600, proteinGoal: 160, carbsGoal: 150, fatGoal: 55, fiberGoal: 30 } },
  { label: "Maintenance", values: { caloriesGoal: 2000, proteinGoal: 150, carbsGoal: 220, fatGoal: 65, fiberGoal: 25 } },
  { label: "Muscle Gain", values: { caloriesGoal: 2800, proteinGoal: 200, carbsGoal: 300, fatGoal: 80, fiberGoal: 30 } },
  { label: "Athlete", values: { caloriesGoal: 3500, proteinGoal: 200, carbsGoal: 450, fatGoal: 100, fiberGoal: 35 } },
];

export function GoalsForm({ goals }: GoalsFormProps) {
  const [values, setValues] = useState({
    caloriesGoal: goals?.caloriesGoal ?? 2000,
    proteinGoal: goals?.proteinGoal ?? 150,
    carbsGoal: goals?.carbsGoal ?? 250,
    fatGoal: goals?.fatGoal ?? 70,
    fiberGoal: goals?.fiberGoal ?? 25,
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  const handleChange = (key: keyof typeof values, value: string) => {
    const num = parseFloat(value);
    if (!isNaN(num)) setValues((prev) => ({ ...prev, [key]: num }));
  };

  const handlePreset = (preset: (typeof PRESETS)[0]) => {
    setValues(preset.values);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await upsertGoals(values);
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  // Estimate calories from macros
  const estimatedCalories = Math.round(
    values.proteinGoal * 4 + values.carbsGoal * 4 + values.fatGoal * 9
  );

  const fields = [
    {
      key: "caloriesGoal" as const,
      label: "Daily Calories",
      unit: "kcal",
      min: 500,
      max: 10000,
      step: 50,
      color: "text-green-600 dark:text-green-400",
    },
    {
      key: "proteinGoal" as const,
      label: "Protein",
      unit: "g",
      min: 0,
      max: 500,
      step: 5,
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      key: "carbsGoal" as const,
      label: "Carbs",
      unit: "g",
      min: 0,
      max: 1000,
      step: 5,
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      key: "fatGoal" as const,
      label: "Fat",
      unit: "g",
      min: 0,
      max: 500,
      step: 5,
      color: "text-red-600 dark:text-red-400",
    },
    {
      key: "fiberGoal" as const,
      label: "Fiber",
      unit: "g",
      min: 0,
      max: 100,
      step: 1,
      color: "text-green-600 dark:text-green-400",
    },
  ];

  return (
    <div className="space-y-6 max-w-lg">
      {/* Presets */}
      <Card>
        <CardContent className="py-5">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Quick Presets</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handlePreset(preset)}
                className="px-3 py-2 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-green-400 dark:hover:border-green-600 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-green-700 dark:hover:text-green-400 transition-colors text-center"
              >
                {preset.label}
                <div className="text-xs text-gray-400 mt-0.5">
                  {preset.values.caloriesGoal} kcal
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Goal fields */}
      <Card>
        <CardContent className="py-5">
          <form onSubmit={handleSubmit} className="space-y-5">
            {fields.map((field) => (
              <div key={field.key}>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {field.label}
                  </label>
                  <span className={`text-lg font-bold ${field.color}`}>
                    {values[field.key]} {field.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={values[field.key]}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>{field.min}</span>
                  <input
                    type="number"
                    value={values[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    min={field.min}
                    max={field.max}
                    className="w-20 text-center px-1 py-0.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                  <span>{field.max}</span>
                </div>
              </div>
            ))}

            {/* Calorie estimate from macros */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Calories from macros</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  ~{estimatedCalories} kcal
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                P×4 + C×4 + F×9 = {values.proteinGoal * 4} + {values.carbsGoal * 4} + {values.fatGoal * 9}
              </p>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              {saved ? "✓ Goals Saved!" : "Save Goals"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
