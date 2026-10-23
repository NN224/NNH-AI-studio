import type { Metadata } from "next";
import type React from "react";
import { ArrowUpRight, Search, Sparkles, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

// Owner preview: every shared building block on one page, so a theme can be judged piece by piece.
export const metadata: Metadata = {
  title: "Component kit",
  robots: { index: false, follow: false },
};

export default function ComponentKitPage(): React.ReactElement {
  return (
    <main dir="ltr" className="min-h-screen bg-background px-8 py-10 text-foreground">
      <h1 className="text-2xl font-semibold">Component kit</h1>
      <p className="mb-10 text-sm text-muted-foreground">The shared pieces every page is built from.</p>

      <section className="mb-12 space-y-4">
        <h2 className="text-base font-semibold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg">
            Continue <ArrowUpRight />
          </Button>
          <Button variant="outline" size="lg">
            <Sparkles /> Generate
          </Button>
          <Button variant="outline" size="icon-lg" aria-label="Generate">
            <Sparkles />
          </Button>
          <Button variant="neutral">Neutral</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Link</Button>
          <Button variant="destructive">Delete</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="chip" size="sm" aria-pressed>
            All
          </Button>
          <Button variant="chip" size="sm" aria-pressed={false}>
            Unanswered
          </Button>
          <Button variant="chip" size="sm" aria-pressed={false}>
            5 stars
          </Button>
        </div>
      </section>

      <section className="mb-12 grid gap-6 md:grid-cols-3">
        <Card size="compact" className="gap-1 p-6">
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
      </section>

      <section className="mb-12 space-y-4">
        <h2 className="text-base font-semibold">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>Published</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="outline">Coming soon</Badge>
        </div>
      </section>

      <section className="max-w-md space-y-3">
        <h2 className="text-base font-semibold">Fields</h2>
        <div className="relative">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search your venue on Google" className="ps-10" />
        </div>
        <Input placeholder="Business name" />
      </section>
    </main>
  );
}
