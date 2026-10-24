// Profile completeness colours. Only the top band is a status; 70-89 stays neutral so the
// list page keeps its one orange (the Add button).
export function getScoreColors(percentage: number): {
  text: string;
  bg: string;
} {
  if (percentage >= 90) return { text: "text-success", bg: "bg-success-bg" };
  if (percentage >= 70) return { text: "text-foreground", bg: "bg-ui-9" };
  if (percentage >= 50) return { text: "text-warning", bg: "bg-warning-bg" };
  return { text: "text-danger", bg: "bg-danger-bg" };
}
