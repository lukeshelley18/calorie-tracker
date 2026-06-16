"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createFoodEntry } from "@/lib/actions";
import { detectMealType } from "@/lib/utils";

interface PhotoFood {
  name: string;
  quantity: number;
  unit: string;
  gramWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

type Phase = "idle" | "preview" | "analyzing" | "question" | "confirming" | "saving" | "success" | "error";

interface PhotoCaptureProps {
  onClose: () => void;
}

export function PhotoCapture({ onClose }: PhotoCaptureProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [imagePreview, setImagePreview] = useState<string>("");
  const [aiDescription, setAiDescription] = useState<string>("");
  const [aiQuestion, setAiQuestion] = useState<string>("");
  const [userAnswer, setUserAnswer] = useState<string>("");
  const [foods, setFoods] = useState<PhotoFood[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFileSelect = useCallback((file: File) => {
    const mime = file.type || "image/jpeg";
    setImageMime(mime);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      // Strip the data URL prefix to get pure base64
      const base64 = dataUrl.split(",")[1];
      setImageBase64(base64);
      setPhase("preview");
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const analyzePhoto = async (followUpAnswer?: string, previousContext?: string) => {
    setPhase("analyzing");
    setErrorMsg("");

    try {
      const body: Record<string, string> = {
        image: imageBase64,
        mimeType: imageMime,
      };
      if (followUpAnswer) body.followUpAnswer = followUpAnswer;
      if (previousContext) body.previousContext = previousContext;

      const res = await fetch("/api/food/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Analysis failed");

      setAiDescription(data.description ?? "");

      if (data.type === "question") {
        setAiQuestion(data.question);
        setUserAnswer("");
        setPhase("question");
      } else if (data.type === "foods") {
        setFoods(data.foods ?? []);
        setPhase("confirming");
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Analysis failed");
      setPhase("error");
    }
  };

  const handleAnswerSubmit = () => {
    if (!userAnswer.trim()) return;
    analyzePhoto(userAnswer.trim(), aiDescription);
  };

  const handleSave = async () => {
    setPhase("saving");
    const mealType = detectMealType();

    try {
      await Promise.all(
        foods.map((food) =>
          createFoodEntry({
            foodName: food.name,
            quantity: food.quantity,
            unit: food.unit,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            fiber: food.fiber,
            confidenceScore: 0.85,
            mealType,
            rawInput: `[Photo] ${aiDescription}`,
          })
        )
      );

      setPhase("success");
      router.refresh();
      setTimeout(() => onClose(), 1500);
    } catch {
      setErrorMsg("Failed to save entries");
      setPhase("error");
    }
  };

  const updateFood = (idx: number, field: keyof PhotoFood, value: number | string) => {
    setFoods((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, [field]: value } : f))
    );
  };

  const removeFood = (idx: number) => {
    setFoods((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            📷 Photo Food Recognition
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">

          {/* IDLE — show upload options */}
          {phase === "idle" && (
            <div className="space-y-3">
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                Take a photo or upload an image of your meal — AI will identify the foods and estimate calories
              </p>

              {/* Camera (mobile) */}
              <button
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.setAttribute("capture", "environment");
                    fileInputRef.current.click();
                  }
                }}
                className="w-full flex items-center justify-center gap-3 py-4 border-2 border-dashed border-green-300 dark:border-green-700 rounded-xl hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
              >
                <span className="text-3xl">📷</span>
                <div className="text-left">
                  <p className="font-medium text-gray-900 dark:text-white">Take a photo</p>
                  <p className="text-xs text-gray-500">Use your camera</p>
                </div>
              </button>

              {/* File upload */}
              <button
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.removeAttribute("capture");
                    fileInputRef.current.click();
                  }
                }}
                className="w-full flex items-center justify-center gap-3 py-4 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <span className="text-3xl">🖼️</span>
                <div className="text-left">
                  <p className="font-medium text-gray-900 dark:text-white">Upload image</p>
                  <p className="text-xs text-gray-500">From your device</p>
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          )}

          {/* PREVIEW — show image + analyze button */}
          {phase === "preview" && imagePreview && (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Food preview"
                  className="w-full max-h-64 object-cover"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setPhase("idle"); setImagePreview(""); setImageBase64(""); }}
                  className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  Retake
                </button>
                <button
                  onClick={() => analyzePhoto()}
                  className="flex-1 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold"
                >
                  Analyze with AI ✨
                </button>
              </div>
            </div>
          )}

          {/* ANALYZING — loading */}
          {phase === "analyzing" && (
            <div className="py-12 flex flex-col items-center gap-4">
              {imagePreview && (
                <div className="relative rounded-xl overflow-hidden w-32 h-32 opacity-60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Analyzing" className="w-full h-full object-cover" />
                </div>
              )}
              <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
              <div className="text-center">
                <p className="font-medium text-gray-900 dark:text-white">Analyzing your meal...</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Claude is identifying foods and estimating nutrition</p>
              </div>
            </div>
          )}

          {/* QUESTION — AI needs more info */}
          {phase === "question" && (
            <div className="space-y-4">
              {imagePreview && (
                <div className="rounded-xl overflow-hidden h-40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Food" className="w-full h-full object-cover" />
                </div>
              )}
              {aiDescription && (
                <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-lg">
                  {aiDescription}
                </p>
              )}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300 flex items-start gap-2">
                  <span className="text-lg leading-none">🤔</span>
                  {aiQuestion}
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAnswerSubmit()}
                  placeholder="Type your answer..."
                  autoFocus
                  className="flex-1 px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                />
                <button
                  onClick={handleAnswerSubmit}
                  disabled={!userAnswer.trim()}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-40 text-white rounded-xl font-medium text-sm"
                >
                  Send
                </button>
              </div>
            </div>
          )}

          {/* CONFIRMING — show foods for review */}
          {phase === "confirming" && (
            <div className="space-y-4">
              {imagePreview && (
                <div className="rounded-xl overflow-hidden h-36">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Food" className="w-full h-full object-cover" />
                </div>
              )}
              {aiDescription && (
                <p className="text-sm text-gray-600 dark:text-gray-400">{aiDescription}</p>
              )}

              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Review and edit before logging:
              </p>

              <div className="space-y-3 max-h-72 overflow-y-auto">
                {foods.map((food, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <input
                        value={food.name}
                        onChange={(e) => updateFood(idx, "name", e.target.value)}
                        className="font-medium text-sm text-gray-900 dark:text-white bg-transparent border-b border-gray-300 dark:border-gray-600 focus:outline-none focus:border-green-500 flex-1 mr-2"
                      />
                      <button
                        onClick={() => removeFood(idx)}
                        className="text-gray-400 hover:text-red-500 flex-shrink-0"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      {(["calories", "protein", "carbs", "fat"] as const).map((field) => (
                        <div key={field} className="text-center">
                          <label className="text-gray-400 uppercase tracking-wide text-[10px]">{field}</label>
                          <input
                            type="number"
                            value={food[field]}
                            onChange={(e) => updateFood(idx, field, Number(e.target.value))}
                            className="w-full text-center font-semibold text-gray-900 dark:text-white bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg py-1 focus:outline-none focus:ring-1 focus:ring-green-500 text-xs"
                          />
                          <span className="text-gray-400 text-[10px]">
                            {field === "calories" ? "kcal" : "g"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 grid grid-cols-4 gap-2 text-center text-sm">
                <div>
                  <p className="text-[10px] text-gray-500 uppercase">Total Cal</p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {Math.round(foods.reduce((s, f) => s + f.calories, 0))}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 uppercase">Protein</p>
                  <p className="font-bold text-blue-600 dark:text-blue-400">
                    {Math.round(foods.reduce((s, f) => s + f.protein, 0))}g
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 uppercase">Carbs</p>
                  <p className="font-bold text-amber-600 dark:text-amber-400">
                    {Math.round(foods.reduce((s, f) => s + f.carbs, 0))}g
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 uppercase">Fat</p>
                  <p className="font-bold text-red-600 dark:text-red-400">
                    {Math.round(foods.reduce((s, f) => s + f.fat, 0))}g
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => { setPhase("idle"); setImagePreview(""); setImageBase64(""); setFoods([]); }}
                  className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-800 text-sm"
                >
                  Start over
                </button>
                <button
                  onClick={handleSave}
                  disabled={foods.length === 0}
                  className="flex-1 py-2.5 bg-green-500 hover:bg-green-600 disabled:opacity-40 text-white rounded-xl font-semibold text-sm"
                >
                  Log {foods.length} food{foods.length !== 1 ? "s" : ""}
                </button>
              </div>
            </div>
          )}

          {/* SAVING */}
          {phase === "saving" && (
            <div className="py-8 flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-600 dark:text-gray-400">Saving entries...</p>
            </div>
          )}

          {/* SUCCESS */}
          {phase === "success" && (
            <div className="py-8 flex flex-col items-center gap-3 text-center">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-semibold text-gray-900 dark:text-white">Foods logged successfully!</p>
            </div>
          )}

          {/* ERROR */}
          {phase === "error" && (
            <div className="space-y-3">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-400">
                {errorMsg || "Something went wrong"}
              </div>
              <button
                onClick={() => setPhase("idle")}
                className="w-full py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
