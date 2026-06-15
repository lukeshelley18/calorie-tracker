import { FoodInput } from "@/components/food-log/food-input";
import { FoodLogView } from "@/components/food-log/food-log-view";

export const dynamic = "force-dynamic";

export default function LogPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Food Log</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-0.5">
          Search, browse, and manage your food history
        </p>
      </div>

      <FoodInput />
      <FoodLogView />
    </div>
  );
}
