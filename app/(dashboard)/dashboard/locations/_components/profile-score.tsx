export function getScoreColors(percentage: number): {
  text: string;
  bg: string;
  border: string;
  fill: string;
  hex: string;
} {
  if (percentage >= 90)
    return {
      text: "text-success",
      bg: "bg-success-bg",
      border: "border-success-border/20",
      fill: "bg-success-bg/10",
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
      text: "text-warning",
      bg: "bg-warning-bg",
      border: "border-warning-border/20",
      fill: "bg-warning-bg/10",
      hex: "#F59E0B",
    };
  return {
    text: "text-danger",
    bg: "bg-danger-bg",
    border: "border-danger-border/20",
    fill: "bg-danger-bg/10",
    hex: "#EF4444",
  };
}
