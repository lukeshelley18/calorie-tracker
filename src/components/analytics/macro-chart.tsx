"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatDateShort } from "@/lib/utils";
import type { AnalyticsDataPoint, DailyGoals } from "@/types";

interface MacroChartProps {
  data: AnalyticsDataPoint[];
  goals: DailyGoals | null;
}

export function MacroChart({ data, goals }: MacroChartProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Macro Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
            No data yet
          </div>
        </CardContent>
      </Card>
    );
  }

  const avg = {
    protein: data.reduce((s, d) => s + d.protein, 0) / data.length,
    carbs: data.reduce((s, d) => s + d.carbs, 0) / data.length,
    fat: data.reduce((s, d) => s + d.fat, 0) / data.length,
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Macro Trends</CardTitle>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Avg P:{Math.round(avg.protein)}g C:{Math.round(avg.carbs)}g F:{Math.round(avg.fat)}g
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="date"
              tickFormatter={formatDateShort}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              unit="g"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value: number, name: string) => [
                `${Math.round(value * 10) / 10}g`,
                name.charAt(0).toUpperCase() + name.slice(1),
              ]}
              labelFormatter={formatDateShort}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px" }}
              formatter={(value) => value.charAt(0).toUpperCase() + value.slice(1)}
            />
            <Bar dataKey="protein" fill="#3b82f6" radius={[2, 2, 0, 0]} maxBarSize={16} />
            <Bar dataKey="carbs" fill="#f59e0b" radius={[2, 2, 0, 0]} maxBarSize={16} />
            <Bar dataKey="fat" fill="#ef4444" radius={[2, 2, 0, 0]} maxBarSize={16} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
