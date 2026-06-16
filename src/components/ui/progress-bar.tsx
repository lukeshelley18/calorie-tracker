import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0–100
  className?: string;
  color?: string;
  showOverflow?: boolean;
  size?: "sm" | "md" | "lg";
}

const gradients: Record<string, string> = {
  "bg-green-500":  "from-green-400 to-emerald-500",
  "bg-blue-500":   "from-blue-400 to-indigo-500",
  "bg-amber-500":  "from-amber-400 to-orange-500",
  "bg-rose-500":   "from-rose-400 to-red-500",
  "bg-purple-500": "from-purple-400 to-violet-500",
};

export function ProgressBar({
  value,
  className,
  color = "bg-green-500",
  showOverflow = true,
  size = "md",
}: ProgressBarProps) {
  const isOver = value > 100;
  const display = Math.min(value, 100);
  const gradient = gradients[color] ?? "from-green-400 to-emerald-500";

  const heights = { sm: "h-1.5", md: "h-2.5", lg: "h-3.5" };

  return (
    <div
      className={cn(
        "rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800/80",
        heights[size],
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full bg-gradient-to-r progress-animate",
          isOver && showOverflow ? "from-red-400 to-rose-500" : gradient
        )}
        style={{ width: `${display}%` }}
      />
    </div>
  );
}
