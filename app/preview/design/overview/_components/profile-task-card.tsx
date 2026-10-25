import type React from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardLabel } from "./review-draft-card";

export function ProfileTaskCard(): React.ReactElement {
  return (
    <Card size="compact" className="gap-4 p-6">
      <CardLabel
        type="Profile"
        why="Your description doesn't mention 'rooftop'. 120 people searched it last month."
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline">
          <Sparkles /> Let the AI write it
        </Button>
        <Button variant="ghost">Open Profile</Button>
      </div>
      <p className="text-xs text-muted-foreground">
        You approve before anything changes on Google.
      </p>
    </Card>
  );
}
