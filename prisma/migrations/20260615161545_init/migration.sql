-- CreateTable
CREATE TABLE "FoodEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "foodName" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "calories" REAL NOT NULL,
    "protein" REAL NOT NULL,
    "carbs" REAL NOT NULL,
    "fat" REAL NOT NULL,
    "fiber" REAL,
    "sugar" REAL,
    "confidenceScore" REAL NOT NULL DEFAULT 1.0,
    "mealType" TEXT,
    "fdcId" TEXT,
    "rawInput" TEXT,
    "logDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WeightEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "weight" REAL NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'lbs',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "DailyGoals" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "caloriesGoal" REAL NOT NULL DEFAULT 2000,
    "proteinGoal" REAL NOT NULL DEFAULT 150,
    "carbsGoal" REAL NOT NULL DEFAULT 250,
    "fatGoal" REAL NOT NULL DEFAULT 70,
    "fiberGoal" REAL NOT NULL DEFAULT 25,
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CachedFood" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "searchKey" TEXT NOT NULL,
    "fdcId" TEXT,
    "foodName" TEXT NOT NULL,
    "nutritionData" TEXT NOT NULL,
    "usageCount" INTEGER NOT NULL DEFAULT 1,
    "lastUsed" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "FrequentFood" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "foodName" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "lastUsed" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "CachedFood_searchKey_key" ON "CachedFood"("searchKey");

-- CreateIndex
CREATE UNIQUE INDEX "FrequentFood_foodName_key" ON "FrequentFood"("foodName");
