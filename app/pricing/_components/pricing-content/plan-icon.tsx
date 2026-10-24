"use client";

export function PlanIcon({
  icon: Icon,
}: {
  icon: React.ElementType;
}): React.ReactElement {
  return (
    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-muted text-foreground">
      <Icon className="w-6 h-6" />
    </div>
  );
}
