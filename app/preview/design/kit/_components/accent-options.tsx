import type React from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Owner preview: where the black element goes, on the same three cards (styles/accent-candidates.css).
const OPTIONS = [
  { id: "button", label: "1. Black button", note: "The main action is black with a light running round its edge." },
  { id: "numbers", label: "2. Black numbers", note: "The key numbers sit on black; the main action stays orange." },
] as const;

function SampleCards(): React.ReactElement {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <Card size="compact" data-stat className="gap-1 p-6">
        <p className="text-sm text-muted-foreground">Profile views, last 7 days</p>
        <p className="text-4xl font-semibold tracking-tight">1,058</p>
        <p className="text-sm text-success">+12% on the week before</p>
      </Card>
      <Card size="compact" className="gap-3 p-6">
        <div className="flex items-center gap-1 text-primary">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="size-4 fill-current" />
          ))}
        </div>
        <p className="text-sm">Great atmosphere and the staff were friendly.</p>
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Mariam · 2 days ago</p>
          <Button variant="outline" size="sm">
            Reply
          </Button>
        </div>
      </Card>
      <Card size="compact" className="gap-4 p-6">
        <div className="space-y-1">
          <p className="font-semibold">3 reviews are waiting</p>
          <p className="text-sm text-muted-foreground">Replies are drafted and ready to check.</p>
        </div>
        <Button size="lg" className="self-start">
          Check replies
        </Button>
      </Card>
    </div>
  );
}

export function AccentOptions(): React.ReactElement {
  return (
    <section className="mb-12 space-y-10">
      <h2 className="text-base font-semibold">Where the black goes</h2>
      {OPTIONS.map((option) => (
        <div key={option.id} data-accent-option={option.id} className="space-y-4">
          <div>
            <p className="text-sm font-semibold">{option.label}</p>
            <p className="text-sm text-muted-foreground">{option.note}</p>
          </div>
          <SampleCards />
        </div>
      ))}
    </section>
  );
}
