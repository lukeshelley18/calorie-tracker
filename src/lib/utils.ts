import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, startOfDay, endOfDay, subDays } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCalories(cal: number): string {
  return Math.round(cal).toLocaleString();
}

export function formatMacro(g: number): string {
  return Math.round(g * 10) / 10 + "g";
}

export function formatWeight(w: number, unit = "lbs"): string {
  return (Math.round(w * 10) / 10).toString() + " " + unit;
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), "MMM d, yyyy");
}

export function formatTime(date: Date | string): string {
  return format(new Date(date), "h:mm a");
}

export function formatDateShort(date: Date | string): string {
  return format(new Date(date), "MMM d");
}

export function getTodayRange() {
  const now = new Date();
  return {
    start: startOfDay(now),
    end: endOfDay(now),
  };
}

export function getDateRange(days: number) {
  const end = endOfDay(new Date());
  const start = startOfDay(subDays(new Date(), days - 1));
  return { start, end };
}

export function toDateString(date: Date | string): string {
  return format(new Date(date), "yyyy-MM-dd");
}

export function getConfidenceColor(score: number): string {
  if (score >= 0.8) return "text-green-600 dark:text-green-400";
  if (score >= 0.5) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

export function getConfidenceLabel(score: number): string {
  if (score >= 0.8) return "High";
  if (score >= 0.5) return "Medium";
  return "Low";
}

export function getMacroColor(macro: "protein" | "carbs" | "fat" | "fiber"): string {
  const colors = {
    protein: "bg-blue-500",
    carbs: "bg-amber-500",
    fat: "bg-rose-500",
    fiber: "bg-green-500",
  };
  return colors[macro];
}

export function getMacroHex(macro: "calories" | "protein" | "carbs" | "fat"): string {
  const colors = {
    calories: "#22c55e",
    protein: "#3b82f6",
    carbs: "#f59e0b",
    fat: "#ef4444",
  };
  return colors[macro];
}

export function clampProgress(value: number, goal: number): number {
  if (goal === 0) return 0;
  return Math.min((value / goal) * 100, 100);
}

export function detectMealType(): string {
  const hour = new Date().getHours();
  if (hour < 10) return "breakfast";
  if (hour < 14) return "lunch";
  if (hour < 18) return "snack";
  return "dinner";
}

// Normalize a food name for cache lookup
export function normalizeFoodKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
