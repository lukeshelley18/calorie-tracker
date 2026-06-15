import { getGoals } from "@/lib/actions";
import { GoalsForm } from "@/components/goals/goals-form";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const goals = await getGoals();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Daily Goals</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-0.5">
          Set your calorie and macro targets
        </p>
      </div>

      <GoalsForm goals={goals} />
    </div>
  );
}
