import { getWeightEntries } from "@/lib/actions";
import { WeightInput } from "@/components/weight/weight-input";
import { WeightList } from "@/components/weight/weight-list";
import { WeightChart } from "@/components/analytics/weight-chart";

export const dynamic = "force-dynamic";

export default async function WeightPage() {
  const entries = await getWeightEntries(90);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Weight Tracking</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-0.5">
          Log and track your weight over time
        </p>
      </div>

      <WeightInput />

      {entries.length > 0 && (
        <WeightChart entries={entries} />
      )}

      <WeightList entries={entries} />
    </div>
  );
}
