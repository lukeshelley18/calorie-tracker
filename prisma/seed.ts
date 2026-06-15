import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Create default daily goals if none exist
  const existingGoals = await prisma.dailyGoals.findFirst();
  if (!existingGoals) {
    await prisma.dailyGoals.create({
      data: {
        caloriesGoal: Number(process.env.DEFAULT_CALORIE_GOAL) || 2000,
        proteinGoal: Number(process.env.DEFAULT_PROTEIN_GOAL) || 150,
        carbsGoal: Number(process.env.DEFAULT_CARBS_GOAL) || 250,
        fatGoal: Number(process.env.DEFAULT_FAT_GOAL) || 70,
        fiberGoal: 25,
      },
    });
    console.log("✅ Created default daily goals");
  }

  // Seed common food cache entries to reduce API calls
  const commonFoods = [
    {
      searchKey: "egg whole",
      foodName: "Egg, whole, raw, fresh",
      nutritionData: JSON.stringify({
        calories: 143,
        protein: 12.56,
        carbs: 0.72,
        fat: 9.51,
        fiber: 0,
        sugar: 0.37,
        per100g: true,
      }),
    },
    {
      searchKey: "chicken breast",
      foodName: "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
      nutritionData: JSON.stringify({
        calories: 165,
        protein: 31.02,
        carbs: 0,
        fat: 3.57,
        fiber: 0,
        sugar: 0,
        per100g: true,
      }),
    },
    {
      searchKey: "banana",
      foodName: "Bananas, raw",
      nutritionData: JSON.stringify({
        calories: 89,
        protein: 1.09,
        carbs: 22.84,
        fat: 0.33,
        fiber: 2.6,
        sugar: 12.23,
        per100g: true,
      }),
    },
    {
      searchKey: "white rice cooked",
      foodName: "Rice, white, long-grain, regular, cooked",
      nutritionData: JSON.stringify({
        calories: 130,
        protein: 2.69,
        carbs: 28.17,
        fat: 0.28,
        fiber: 0.4,
        sugar: 0,
        per100g: true,
      }),
    },
    {
      searchKey: "oatmeal cooked",
      foodName: "Oatmeal, cooked",
      nutritionData: JSON.stringify({
        calories: 71,
        protein: 2.54,
        carbs: 12.0,
        fat: 1.45,
        fiber: 1.7,
        sugar: 0.28,
        per100g: true,
      }),
    },
  ];

  for (const food of commonFoods) {
    await prisma.cachedFood.upsert({
      where: { searchKey: food.searchKey },
      update: {},
      create: food,
    });
  }
  console.log("✅ Seeded common food cache");

  console.log("\n🎉 Database seeded successfully!");
  console.log("👉 Run `npm run dev` to start the app at http://localhost:3000");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
