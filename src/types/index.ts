// Core nutrition data type
export interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
}

// A parsed food item from AI
export interface ParsedFood {
  name: string;
  quantity: number;
  unit: string;
  gramWeight: number; // estimated total grams for this serving
}

// A food match from the nutrition database
export interface FoodMatch {
  fdcId: string;
  description: string;
  nutrition: NutritionData;
  confidenceScore: number;
  servingInfo?: string;
}

// The result after looking up nutrition for a parsed food
export interface FoodLookupResult {
  parsedFood: ParsedFood;
  matches: FoodMatch[];
  bestMatch: FoodMatch | null;
  confidence: "high" | "medium" | "low";
}

// A food entry saved to the database
export interface FoodEntry {
  id: string;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  sugar?: number | null;
  confidenceScore: number;
  mealType?: string | null;
  fdcId?: string | null;
  rawInput?: string | null;
  logDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

// A weight entry
export interface WeightEntry {
  id: string;
  weight: number;
  unit: string;
  notes?: string | null;
  createdAt: Date;
}

// Daily goals
export interface DailyGoals {
  id: string;
  caloriesGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  fiberGoal: number;
  updatedAt: Date;
  createdAt: Date;
}

// Daily totals computed from food entries
export interface DailyTotals extends NutritionData {
  date: string;
  entryCount: number;
}

// Dashboard stats
export interface DashboardStats {
  today: DailyTotals;
  goals: DailyGoals;
  sevenDayAvg: NutritionData;
  currentWeight: WeightEntry | null;
  streak: number;
}

// Analytics data point
export interface AnalyticsDataPoint {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// API response wrapper
export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

// Meal type options
export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealType = (typeof MEAL_TYPES)[number];
