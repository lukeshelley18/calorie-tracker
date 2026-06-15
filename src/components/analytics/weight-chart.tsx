"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatDateShort, formatWeight } from "@/lib/utils";
import type { WeightEntry } from "@/types";

interface WeightChartProps {
  entries: WeightEntry[];
}

export function WeightChart({ entries }: WeightChartProps) {
  if (entries.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Weight Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center text-gray-400 text-sm text-center">
            Log at least 2 weight entries to see your trend
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = [...entries]
    .reverse()
    .map((e) => ({
      date: new Date(e.createdAt).toISOString().split("T")[0],
      weight: e.weight,
      unit: e.unit,
    }));

  const first = chartData[0].weight;
  const last = chartData[chartData.length - 1].weight;
  const change = last - first;
  const unit = entries[0]?.unit ?? "lbs";

  const minWeight = Math.min(...chartData.map((d) => d.weight));
  const maxWeight = Math.max(...chartData.map((d) => d.weight));
  const padding = (maxWeight - minWeight) * 0.15 || 2;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Weight Trend</CardTitle>
          <div className="text-xs">
            <span className="text-gray-500 dark:text-gray-400">Change: </span>
            <span
              className={
                change < 0
                  ? "text-green-600 dark:text-green-400 font-semibold"
                  : change > 0
                  ? "text-red-600 dark:text-red-400 font-semibold"
                  : "text-gray-600 dark:text-gray-400 font-semibold"
              }
            >
              {change > 0 ? "+" : ""}{Math.round(change * 10) / 10} {unit}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="date"
              tickFormatter={formatDateShort}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[minWeight - padding, maxWeight + padding]}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${Math.round(v * 10) / 10}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value: number) => [formatWeight(value, unit), "Weight"]}
              labelFormatter={formatDateShort}
            />
            <Line
              type="monotone"
              dataKey="weight"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={{ r: 3, fill: "#8b5cf6" }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
