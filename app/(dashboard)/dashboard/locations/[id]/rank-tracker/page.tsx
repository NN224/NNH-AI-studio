// app/(dashboard)/dashboard/locations/[id]/rank-tracker/page.tsx
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { keywords, locations } from "@/lib/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trophy, TrendingUp, TrendingDown, Minus, Target } from "lucide-react";
import { AddKeywordButton } from "@/components/locations/rank-tracker/add-keyword-button";
import { RefreshRankButton } from "@/components/locations/rank-tracker/refresh-rank-button";

interface RankTrackerPageProps {
  params: Promise<{ id: string }>;
}

export default async function RankTrackerPage({ params }: RankTrackerPageProps) {
  const { id: locationId } = await params;

  // Verify user authentication
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. جلب الموقع للتأكد من وجوده وملكيته
  const location = await db
    .select({
      id: locations.id,
      locationName: locations.locationName,
      websiteUrl: locations.websiteUrl,
    })
    .from(locations)
    .where(
      and(
        eq(locations.id, locationId),
        sql`${locations.accountId} IN (
          SELECT id FROM google_accounts WHERE profile_id = ${user.id}
        )`
      )
    )
    .limit(1);

  if (location.length === 0) {
    notFound();
  }

  const locationData = location[0];

  // 2. جلب الكلمات
  const keywordsList = await db.query.keywords.findMany({
    where: eq(keywords.locationId, locationId),
    orderBy: [desc(keywords.updatedAt)],
  });

  // حساب الإحصائيات البسيطة
  const top3 = keywordsList.filter((k) => k.currentRank !== null && k.currentRank <= 3).length;
  const top10 = keywordsList.filter((k) => k.currentRank !== null && k.currentRank <= 10).length;

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Rank Tracker</h2>
          <p className="text-muted-foreground">
            Tracking organic search positions for{" "}
            <span className="font-semibold text-foreground">
              {locationData.websiteUrl || "your website"}
            </span>
          </p>
        </div>
        <AddKeywordButton locationId={locationId} />
      </div>

      {/* تنبيه إذا لم يكن هناك موقع إلكتروني */}
      {!locationData.websiteUrl && (
        <div className="rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-400 p-4 text-yellow-700 dark:text-yellow-400">
          <p className="font-bold">Missing Website URL</p>
          <p className="text-sm">
            Please go to Business Info settings and add your website URL to start
            tracking ranks accurately.
          </p>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Keywords Tracked</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{keywordsList.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Top 3</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{top3}</div>
            <p className="text-xs text-muted-foreground">Domination zone</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Top 10</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{top10}</div>
            <p className="text-xs text-muted-foreground">First page results</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table */}
      <Card>
        <CardHeader>
          <CardTitle>Keyword Positions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Keyword</TableHead>
                <TableHead>Current Rank</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Last Check</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keywordsList.map((kw) => (
                <TableRow key={kw.id}>
                  <TableCell className="font-medium text-base">{kw.term}</TableCell>
                  <TableCell>
                    {kw.currentRank ? (
                      <Badge
                        variant={
                          kw.currentRank <= 3
                            ? "default"
                            : kw.currentRank <= 10
                              ? "secondary"
                              : "outline"
                        }
                        className="text-sm px-3 py-1"
                      >
                        #{kw.currentRank}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">
                        Not in Top 100
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {calculateChange(kw.currentRank, kw.previousRank)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {kw.lastCheck
                      ? new Date(kw.lastCheck).toLocaleDateString()
                      : "Just now"}
                  </TableCell>
                  <TableCell className="text-right">
                    <RefreshRankButton keywordId={kw.id} locationId={locationId} />
                  </TableCell>
                </TableRow>
              ))}
              {keywordsList.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-12 text-muted-foreground"
                  >
                    <Target className="h-10 w-10 mx-auto mb-3 opacity-20" />
                    No keywords yet. Add your first keyword to start tracking!
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// دالة مساعدة لحساب التغيير وعرض الأيقونات
function calculateChange(
  current: number | null,
  previous: number | null
): React.ReactNode {
  if (!current || !previous) {
    return (
      <Minus className="h-4 w-4 text-muted-foreground opacity-50" />
    );
  }

  // تذكر: في الرانك، الرقم الأقل هو الأفضل (1 أفضل من 10)
  // لذلك: إذا كان السابق 10 والحالي 5 -> الفرق 5 (إيجابي، صعود)
  const diff = previous - current;

  if (diff > 0) {
    return (
      <div className="flex items-center text-green-600 font-medium">
        <TrendingUp className="h-4 w-4 mr-1" /> {diff}
      </div>
    );
  }
  if (diff < 0) {
    return (
      <div className="flex items-center text-red-500 font-medium">
        <TrendingDown className="h-4 w-4 mr-1" /> {Math.abs(diff)}
      </div>
    );
  }
  return (
    <div className="flex items-center text-muted-foreground">
      <Minus className="h-4 w-4 mr-1" /> 0
    </div>
  );
}

