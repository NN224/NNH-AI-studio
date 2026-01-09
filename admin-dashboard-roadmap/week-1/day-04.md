# 📅 Day 4: Real-time Health Monitoring

**التاريخ:** أسبوع 1 - يوم 4  
**المدة المتوقعة:** 6-8 ساعات  
**الأولوية:** 🟡 High

---

## 🎯 الأهداف

بنهاية هذا اليوم، راح يكون عندك:

- ✅ Auto-refresh every 60 seconds
- ✅ Manual refresh button
- ✅ Health history viewer
- ✅ Performance metrics tracking
- ✅ Component-specific detail pages

---

## 📋 المهام التفصيلية

### ✅ Task 1: Auto-refresh Client Component (2 ساعات)

**الملف:** `components/admin/auto-refresh-wrapper.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";

interface AutoRefreshWrapperProps {
  children: React.ReactNode;
  intervalSeconds?: number;
}

export function AutoRefreshWrapper({
  children,
  intervalSeconds = 60,
}: AutoRefreshWrapperProps) {
  const router = useRouter();
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(intervalSeconds);

  useEffect(() => {
    // Countdown timer
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          return intervalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    // Auto-refresh
    const refreshInterval = setInterval(() => {
      router.refresh();
      setLastRefresh(new Date());
      setCountdown(intervalSeconds);
    }, intervalSeconds * 1000);

    return () => {
      clearInterval(countdownInterval);
      clearInterval(refreshInterval);
    };
  }, [router, intervalSeconds]);

  return (
    <div>
      {/* Status Bar */}
      <div className="fixed bottom-4 right-4 z-50">
        <Badge variant="outline" className="bg-background">
          <Clock className="h-3 w-3 mr-2" />
          Next refresh in {countdown}s
        </Badge>
      </div>

      {children}
    </div>
  );
}
```

**تحديث:** `app/(dashboard)/dashboard/admin/page.tsx`

```typescript
// في أعلى الملف
import { AutoRefreshWrapper } from "@/components/admin/auto-refresh-wrapper";

// في الـ return
export default async function AdminMissionControl() {
  // ... existing code ...

  return (
    <AutoRefreshWrapper>
      <div className="space-y-6 p-6">
        {/* ... existing content ... */}
      </div>
    </AutoRefreshWrapper>
  );
}
```

---

### ✅ Task 2: Health History Viewer (2 ساعات)

**الملف:** `app/(dashboard)/dashboard/admin/health/page.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { systemHealthLogs } from "@/lib/db/schema";
import { desc, sql } from "drizzle-orm";
import { HealthHistoryChart } from "@/components/admin/health-history-chart";
import { HealthLogTable } from "@/components/admin/health-log-table";

export const dynamic = "force-dynamic";

export default async function HealthHistoryPage() {
  // Get last 100 health checks
  const logs = await db
    .select()
    .from(systemHealthLogs)
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(100);

  // Get stats by component
  const statsByComponent = await db
    .select({
      component: systemHealthLogs.checkType,
      avgResponseTime: sql<number>`AVG(${systemHealthLogs.responseTime})`,
      totalChecks: sql<number>`COUNT(*)`,
      healthyCount: sql<number>`COUNT(*) FILTER (WHERE ${systemHealthLogs.status} = 'healthy')`,
      warningCount: sql<number>`COUNT(*) FILTER (WHERE ${systemHealthLogs.status} = 'warning')`,
      criticalCount: sql<number>`COUNT(*) FILTER (WHERE ${systemHealthLogs.status} = 'critical')`,
    })
    .from(systemHealthLogs)
    .groupBy(systemHealthLogs.checkType);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Health History</h1>
        <p className="text-muted-foreground">Last 100 health checks</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statsByComponent.map((stat) => (
          <Card key={stat.component}>
            <CardHeader>
              <CardTitle className="text-sm">{stat.component}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Healthy:</span>
                  <span className="font-bold text-green-500">
                    {stat.healthyCount}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Warning:</span>
                  <span className="font-bold text-yellow-500">
                    {stat.warningCount}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Critical:</span>
                  <span className="font-bold text-red-500">
                    {stat.criticalCount}
                  </span>
                </div>
                {stat.avgResponseTime && (
                  <div className="flex justify-between text-sm pt-2 border-t">
                    <span>Avg Time:</span>
                    <span className="font-bold">
                      {Math.round(stat.avgResponseTime)}ms
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <HealthHistoryChart logs={logs} />

      {/* Table */}
      <HealthLogTable logs={logs} />
    </div>
  );
}
```

**الملف:** `components/admin/health-history-chart.tsx`

```typescript
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface HealthLog {
  checkType: string;
  responseTime: number | null;
  status: string;
  checkedAt: Date;
}

export function HealthHistoryChart({ logs }: { logs: HealthLog[] }) {
  // Group by checkType
  const componentTypes = [...new Set(logs.map((l) => l.checkType))];

  const datasets = componentTypes.map((type) => {
    const componentLogs = logs
      .filter((l) => l.checkType === type)
      .slice(0, 20)
      .reverse();

    return {
      label: type,
      data: componentLogs.map((l) => l.responseTime || 0),
      borderColor: getColorForComponent(type),
      backgroundColor: getColorForComponent(type, 0.1),
    };
  });

  const data = {
    labels: datasets[0]?.data.map((_, i) => i + 1) || [],
    datasets,
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Response Time Trend (Last 20 checks)</CardTitle>
      </CardHeader>
      <CardContent>
        <Line
          data={data}
          options={{
            responsive: true,
            plugins: {
              legend: { position: "top" },
            },
            scales: {
              y: {
                beginAtZero: true,
                title: { display: true, text: "Response Time (ms)" },
              },
            },
          }}
        />
      </CardContent>
    </Card>
  );
}

function getColorForComponent(type: string, alpha = 1) {
  const colors: Record<string, string> = {
    database: `rgba(59, 130, 246, ${alpha})`, // blue
    google_api: `rgba(239, 68, 68, ${alpha})`, // red
    ai: `rgba(168, 85, 247, ${alpha})`, // purple
    inngest: `rgba(34, 197, 94, ${alpha})`, // green
    supabase: `rgba(14, 165, 233, ${alpha})`, // sky
    stripe: `rgba(249, 115, 22, ${alpha})`, // orange
  };
  return colors[type] || `rgba(107, 114, 128, ${alpha})`;
}
```

---

### ✅ Task 3: Health Log Table (1 ساعة)

**الملف:** `components/admin/health-log-table.tsx`

```typescript
"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HealthLog {
  id: string;
  checkType: string;
  status: string;
  responseTime: number | null;
  errorMessage: string | null;
  checkedAt: Date;
}

export function HealthLogTable({ logs }: { logs: HealthLog[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Health Checks</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Component</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Response Time</TableHead>
              <TableHead>Checked At</TableHead>
              <TableHead>Error</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-medium">{log.checkType}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      log.status === "healthy"
                        ? "default"
                        : log.status === "warning"
                        ? "secondary"
                        : "destructive"
                    }
                  >
                    {log.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {log.responseTime ? `${log.responseTime}ms` : "-"}
                </TableCell>
                <TableCell>
                  {new Date(log.checkedAt).toLocaleString("ar-AE")}
                </TableCell>
                <TableCell className="max-w-xs truncate">
                  {log.errorMessage || "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
```

---

### ✅ Task 4: Add Chart.js Dependency (0.5 ساعة)

```bash
pnpm add chart.js react-chartjs-2
```

---

### ✅ Task 5: Component Detail Pages (2 ساعات)

**الملف:** `app/(dashboard)/dashboard/admin/health/[component]/page.tsx`

```typescript
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { systemHealthLogs } from "@/lib/db/schema";
import { desc, eq, and, gte } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ComponentDetailPageProps {
  params: {
    component: string;
  };
}

export default async function ComponentDetailPage({
  params,
}: ComponentDetailPageProps) {
  const componentName = decodeURIComponent(params.component);

  // Get logs for this component (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const logs = await db
    .select()
    .from(systemHealthLogs)
    .where(
      and(
        eq(systemHealthLogs.checkType, componentName),
        gte(systemHealthLogs.checkedAt, sevenDaysAgo)
      )
    )
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(100);

  if (logs.length === 0) {
    notFound();
  }

  // Calculate stats
  const totalChecks = logs.length;
  const healthyCount = logs.filter((l) => l.status === "healthy").length;
  const warningCount = logs.filter((l) => l.status === "warning").length;
  const criticalCount = logs.filter((l) => l.status === "critical").length;

  const avgResponseTime =
    logs.reduce((sum, l) => sum + (l.responseTime || 0), 0) / totalChecks;

  const uptime = ((healthyCount / totalChecks) * 100).toFixed(2);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold capitalize">{componentName}</h1>
        <p className="text-muted-foreground">Last 7 days performance</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Uptime</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-500">{uptime}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Avg Response</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{Math.round(avgResponseTime)}ms</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total Checks</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalChecks}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Badge variant="default">{healthyCount}</Badge>
            <Badge variant="secondary">{warningCount}</Badge>
            <Badge variant="destructive">{criticalCount}</Badge>
          </CardContent>
        </Card>
      </div>

      {/* Recent Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Checks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {logs.slice(0, 20).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-3 border rounded"
              >
                <div>
                  <Badge
                    variant={
                      log.status === "healthy"
                        ? "default"
                        : log.status === "warning"
                        ? "secondary"
                        : "destructive"
                    }
                  >
                    {log.status}
                  </Badge>
                  {log.errorMessage && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {log.errorMessage}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">
                    {log.responseTime ? `${log.responseTime}ms` : "-"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(log.checkedAt).toLocaleString("ar-AE")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## ✅ Checklist:

- [ ] **Auto-refresh:** Dashboard يتحدث كل دقيقة تلقائياً
- [ ] **Countdown:** في countdown timer يبين متى التحديث الجاي
- [ ] **Health history:** صفحة `/admin/health` تعرض الـ history
- [ ] **Charts:** Chart.js installed ويعرض الـ trends
- [ ] **Component details:** صفحات تفصيلية لكل component
- [ ] **Performance tracking:** متوسط وقت الاستجابة يتحسب صح

---

## 🎯 النتيجة المتوقعة

```
✅ Real-time Monitoring:
   - Auto-refresh every 60s
   - Health history page
   - Performance charts
   - Component detail pages
   - Uptime tracking
```

**🎉 Day 4 Complete! جاهز لـ Day 5 → Inngest Auto-Monitoring**
