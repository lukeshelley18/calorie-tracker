"use client";

import { useState, useEffect } from "react";
import { FoodList } from "./food-list";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { format, subDays } from "date-fns";
import type { FoodEntry } from "@/types";

type DateFilter = "today" | "week" | "month" | "custom";

export function FoodLogView() {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<DateFilter>("today");
  const [search, setSearch] = useState("");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const today = format(new Date(), "yyyy-MM-dd");

      if (filter === "today") {
        params.set("date", today);
      } else if (filter === "week") {
        params.set("startDate", format(subDays(new Date(), 6), "yyyy-MM-dd"));
        params.set("endDate", today);
      } else if (filter === "month") {
        params.set("startDate", format(subDays(new Date(), 29), "yyyy-MM-dd"));
        params.set("endDate", today);
      } else if (filter === "custom" && customStart) {
        params.set("startDate", customStart);
        params.set("endDate", customEnd);
      }

      if (search) params.set("search", search);

      const res = await fetch(`/api/entries?${params}`);
      const data = await res.json();
      setEntries(data.entries ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [filter, search, customStart, customEnd]);

  const filterButtons: { key: DateFilter; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardContent className="py-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Date filter tabs */}
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5 gap-0.5">
              {filterButtons.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    filter === key
                      ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Custom date range */}
            {filter === "custom" && (
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  max={customEnd}
                  className="px-2 py-1 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  min={customStart}
                  max={format(new Date(), "yyyy-MM-dd")}
                  className="px-2 py-1 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                />
              </div>
            )}

            {/* Search */}
            <div className="ml-auto">
              <div className="relative">
                <svg
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search foods..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-green-500 w-40"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Export buttons */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-gray-500 dark:text-gray-400">Export:</span>
        {[
          { label: "CSV (Food)", href: "/api/export?type=food&format=csv" },
          { label: "CSV (Weight)", href: "/api/export?type=weight&format=csv" },
          { label: "Full Backup", href: "/api/export?type=full" },
        ].map(({ label, href }) => (
          <a
            key={label}
            href={href}
            download
            className="text-xs px-2.5 py-1 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            {label}
          </a>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <FoodList
          entries={entries}
          title={`Food History`}
          showDate
          emptyMessage="No food entries found for this period."
        />
      )}
    </div>
  );
}
