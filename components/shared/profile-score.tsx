export function getScoreColors(percentage: number): {
  text: string;
  bg: string;
  border: string;
  fill: string;
  hex: string;
} {
  if (percentage >= 90)
    return {
      text: "text-emerald-400",
      bg: "bg-emerald-500",
      border: "border-emerald-500/20",
      fill: "bg-emerald-500/10",
      hex: "#10B981",
    };
  if (percentage >= 70)
    return {
      text: "text-primary",
      bg: "bg-primary",
      border: "border-primary/20",
      fill: "bg-primary/10",
      hex: "#FF6B00",
    };
  if (percentage >= 50)
    return {
      text: "text-amber-400",
      bg: "bg-amber-500",
      border: "border-amber-500/20",
      fill: "bg-amber-500/10",
      hex: "#F59E0B",
    };
  return {
    text: "text-red-400",
    bg: "bg-red-500",
    border: "border-red-500/20",
    fill: "bg-red-500/10",
    hex: "#EF4444",
  };
}
