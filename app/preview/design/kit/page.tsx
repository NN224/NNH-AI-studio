import type { Metadata } from "next";
import type React from "react";
import { ArrowUpRight, Search, Sparkles, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CountUp, ReplyButton } from "./_components/kit-interactions";

// Owner preview: every shared building block on one page, so a theme can be judged piece by piece.
export const metadata: Metadata = {
  title: "Component kit",
  robots: { index: false, follow: false },
};

export default function ComponentKitPage(): React.ReactElement {
  return (
    <main dir="ltr" className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-8">
      <h1 className="text-2xl font-semibold">Component kit</h1>
      <p className="mb-8 text-sm text-muted-foreground">The shared pieces every page is built from.</p>

      <section className="mb-8 space-y-4">
        <h2 className="text-base font-semibold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg">
            Continue <ArrowUpRight />
          </Button>
          <Button variant="outline">
            <Sparkles /> Generate
          </Button>
          <Button variant="outline" size="icon" aria-label="Generate">
            <Sparkles />
          </Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">Delete</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter reviews">
          <Button variant="outline" size="sm" aria-pressed>
            All
          </Button>
          <Button variant="outline" size="sm" aria-pressed={false}>
            Unanswered
          </Button>
          <Button variant="outline" size="sm" aria-pressed={false}>
            5 stars
          </Button>
        </div>
      </section>

      <section className="mb-8 grid gap-4 md:grid-cols-3">
        <Card size="compact" className="gap-1 p-6">
          <p className="text-sm text-muted-foreground">Profile views, last 7 days</p>
          <p className="text-4xl font-semibold tracking-tight tabular-nums">
            <CountUp value={1058} />
          </p>
          <p className="text-sm text-success">+12% on the week before</p>
          <p className="mt-4 text-sm text-muted-foreground tabular-nums">Calls 64 · Directions 112</p>
        </Card>
        <Card size="compact" className="gap-4 p-6">
          <div className="flex items-center gap-1 text-primary">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="size-4 fill-current" />
            ))}
          </div>
          <p className="text-sm">Great atmosphere and the staff were friendly.</p>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Mariam · 2 days ago</p>
            <ReplyButton />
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

      <section className="mb-8 space-y-4">
        <h2 className="text-base font-semibold">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>Published</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="outline">Coming soon</Badge>
        </div>
      </section>

      <section className="max-w-md space-y-4">
        <h2 className="text-base font-semibold">Fields</h2>
        <div className="space-y-2">
          <Label htmlFor="kit-search">Your venue on Google</Label>
          <div className="relative">
            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="kit-search" placeholder="Search by name" className="ps-10" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="kit-name">Business name</Label>
          <Input id="kit-name" placeholder="Your venue name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="kit-tone">Reply tone</Label>
          <Select defaultValue="friendly">
            <SelectTrigger id="kit-tone" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="friendly">Friendly</SelectItem>
              <SelectItem value="formal">Formal</SelectItem>
              <SelectItem value="short">Short</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>
    </main>
  );
}
