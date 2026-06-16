"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FoodMatchSelector } from "./food-match-selector";
import { BarcodeScanner } from "./barcode-scanner";
import { PhotoCapture } from "./photo-capture";
import { createFoodEntry } from "@/lib/actions";
import { detectMealType } from "@/lib/utils";
import type { FoodLookupResult, FoodMatch } from "@/types";

type Phase =
  | "idle"
  | "parsing"
  | "needs_selection"
  | "saving"
  | "success"
  | "error";

interface PendingFood {
  result: FoodLookupResult;
  selectedMatch: FoodMatch | null;
}

export function FoodInput() {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [pendingFoods, setPendingFoods] = useState<PendingFood[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [successCount, setSuccessCount] = useState(0);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showBarcode, setShowBarcode] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  // Fetch autocomplete suggestions
  const fetchSuggestions = useCallback(async (prefix: string) => {
    if (prefix.length < 2) { setSuggestions([]); return; }
    try {
      const res = await fetch(`/api/food/search?suggest=${encodeURIComponent(prefix)}`);
      const data = await res.json();
      setSuggestions(data.suggestions ?? []);
    } catch {
      setSuggestions([]);
    }
  }, []);

  useEffect(() => {
    const lastWord = input.split(/[,\n]/).pop()?.trim() ?? "";
    if (lastWord.length >= 2) {
      fetchSuggestions(lastWord);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  }, [input, fetchSuggestions]);

  const handleSubmit = async () => {
    const trimmed = input.trim();
    if (!trimmed || phase === "parsing" || phase === "saving") return;

    setPhase("parsing");
    setErrorMsg("");
    setPendingFoods([]);
    setShowSuggestions(false);

    try {
      const res = await fetch("/api/food/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to parse food");
      }

      const results: FoodLookupResult[] = data.results;

      // Separate high-confidence vs needs selection
      const autoSave: FoodLookupResult[] = [];
      const needsSelection: PendingFood[] = [];

      for (const result of results) {
        if (result.confidence === "high" && result.bestMatch) {
          autoSave.push(result);
        } else {
          needsSelection.push({ result, selectedMatch: result.bestMatch });
        }
      }

      // Auto-save high confidence foods immediately
      if (autoSave.length > 0) {
        setPhase("saving");
        const mealType = detectMealType();
        await Promise.all(
          autoSave.map((result) =>
            createFoodEntry({
              foodName: result.bestMatch!.description,
              quantity: result.parsedFood.quantity,
              unit: result.parsedFood.unit,
              calories: result.bestMatch!.nutrition.calories,
              protein: result.bestMatch!.nutrition.protein,
              carbs: result.bestMatch!.nutrition.carbs,
              fat: result.bestMatch!.nutrition.fat,
              fiber: result.bestMatch!.nutrition.fiber,
              sugar: result.bestMatch!.nutrition.sugar,
              confidenceScore: result.bestMatch!.confidenceScore,
              fdcId: result.bestMatch!.fdcId,
              mealType,
              rawInput: trimmed,
            })
          )
        );
      }

      if (needsSelection.length > 0) {
        setPendingFoods(needsSelection);
        setPhase("needs_selection");
      } else {
        setSuccessCount(autoSave.length);
        setPhase("success");
        setInput("");
        router.refresh();
        setTimeout(() => setPhase("idle"), 2500);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      setPhase("error");
    }
  };

  const handleSaveSelections = async () => {
    setPhase("saving");
    const mealType = detectMealType();
    let saved = 0;

    try {
      for (const pending of pendingFoods) {
        const match = pending.selectedMatch;
        if (!match) continue;

        await createFoodEntry({
          foodName: match.description,
          quantity: pending.result.parsedFood.quantity,
          unit: pending.result.parsedFood.unit,
          calories: match.nutrition.calories,
          protein: match.nutrition.protein,
          carbs: match.nutrition.carbs,
          fat: match.nutrition.fat,
          fiber: match.nutrition.fiber,
          sugar: match.nutrition.sugar,
          confidenceScore: match.confidenceScore,
          fdcId: match.fdcId,
          mealType,
          rawInput: input,
        });
        saved++;
      }

      setSuccessCount(saved);
      setPhase("success");
      setInput("");
      setPendingFoods([]);
      router.refresh();
      setTimeout(() => setPhase("idle"), 2500);
    } catch {
      setPhase("error");
      setErrorMsg("Failed to save some entries");
    }
  };

  const handleBarcodeResult = async (barcode: string) => {
    setShowBarcode(false);
    setPhase("parsing");

    try {
      const res = await fetch(`/api/food/search?barcode=${encodeURIComponent(barcode)}`);
      const data = await res.json();

      if (!res.ok || !data.result) {
        throw new Error("Product not found for this barcode");
      }

      const match: FoodMatch = data.result;
      setPendingFoods([{
        result: {
          parsedFood: { name: match.description, quantity: 1, unit: "serving", gramWeight: 100 },
          matches: [match],
          bestMatch: match,
          confidence: "high",
        },
        selectedMatch: match,
      }]);
      setPhase("needs_selection");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Barcode lookup failed");
      setPhase("error");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const placeholders = [
    "2 eggs, 3 slices bacon, and a banana...",
    "Chicken breast 200g with rice...",
    "Big Mac meal with large fries...",
    "Protein shake and an apple...",
    "Half a pepperoni pizza...",
  ];
  const [placeholderIdx] = useState(() => Math.floor(Math.random() * placeholders.length));

  return (
    <div className="space-y-4">
      <Card className="border-green-200/60 dark:border-green-900/40 shadow-md shadow-green-500/5 dark:shadow-green-500/5 ring-1 ring-green-500/10 dark:ring-green-500/10">
        <CardContent className="py-4">
          {/* Input Area */}
          <div className="relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholders[placeholderIdx]}
              rows={2}
              disabled={phase === "parsing" || phase === "saving"}
              className="w-full resize-none bg-transparent text-slate-900 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-600 text-base focus:outline-none"
            />

            {/* Autocomplete suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-10 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg mt-1 overflow-hidden">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                    onClick={() => {
                      // Replace last word with suggestion
                      const parts = input.split(/([,\n])/);
                      parts[parts.length - 1] = " " + s;
                      setInput(parts.join(""));
                      setShowSuggestions(false);
                      inputRef.current?.focus();
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-zinc-800/60">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPhoto(true)}
                className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800/70 font-medium transition-all"
                title="Take photo"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Photo
              </button>
              <button
                onClick={() => setShowBarcode(true)}
                className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800/70 font-medium transition-all"
                title="Scan barcode"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                Barcode
              </button>
              <span className="text-xs text-slate-300 dark:text-zinc-700 font-medium">
                Enter to log
              </span>
            </div>

            <Button
              onClick={handleSubmit}
              loading={phase === "parsing" || phase === "saving"}
              disabled={!input.trim()}
              size="sm"
            >
              {phase === "parsing"
                ? "Analyzing..."
                : phase === "saving"
                ? "Saving..."
                : "Log Food"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Success state */}
      {phase === "success" && (
        <div className="flex items-center gap-2 px-4 py-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl text-green-700 dark:text-green-400">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-sm font-medium">
            Logged {successCount} food{successCount !== 1 ? "s" : ""} successfully!
          </span>
        </div>
      )}

      {/* Error state */}
      {phase === "error" && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <p className="text-sm text-red-700 dark:text-red-400">{errorMsg}</p>
          <button
            onClick={() => setPhase("idle")}
            className="text-red-500 hover:text-red-700 ml-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Food match selector for medium/low confidence */}
      {phase === "needs_selection" && (
        <FoodMatchSelector
          pendingFoods={pendingFoods}
          onUpdate={setPendingFoods}
          onSave={handleSaveSelections}
          onCancel={() => setPhase("idle")}
          saving={false}
        />
      )}

      {/* Photo capture */}
      {showPhoto && (
        <PhotoCapture onClose={() => { setShowPhoto(false); router.refresh(); }} />
      )}

      {/* Barcode scanner */}
      {showBarcode && (
        <BarcodeScanner
          onResult={handleBarcodeResult}
          onClose={() => setShowBarcode(false)}
        />
      )}
    </div>
  );
}
