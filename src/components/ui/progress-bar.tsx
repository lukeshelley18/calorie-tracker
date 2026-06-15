import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0-100
  className?: string;
  color?: string;
  showOverflow?: boolean;
}

export function ProgressBar({
  value,
  className,
  color = "bg-green-500",
  showOverflow = true,
}: ProgressBarProps) {
  const isOver = value > 100;
  const displayValue = Math.min(value, 100);

  return (
    <div className={cn("h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-all duration-300",
          isOver && showOverflow ? "bg-red-500" : color
        )}
        style={{ width: `${displayValue}%` }}
      />
    </div>
  );
}
