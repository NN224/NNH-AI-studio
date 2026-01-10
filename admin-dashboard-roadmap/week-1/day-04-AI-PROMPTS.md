# 🎯 Day 4: AI Agent Prompts - Real-time Health Monitoring

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally**.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-04.md`

---

## 📋 PROMPT 1: Create Auto-Refresh Wrapper Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/auto-refresh-wrapper.tsx`

**Complete exact code required:**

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

**⚠️ Update:** `app/(dashboard)/dashboard/admin/page.tsx` - Wrap content with `<AutoRefreshWrapper>`

---

## 📋 PROMPT 2: Create Health History Page

**🚨 STRICT TASK:**

Create a new file exactly at: `app/(dashboard)/dashboard/admin/health/page.tsx`

**⚠️ NOTE:** Full code in `day-04.md` Task 2. Must include:

- Server Component that fetches last 100 health logs
- Calculate stats by component using SQL aggregations
- Display: `HealthHistoryChart` and `HealthLogTable` components
- Add: `export const dynamic = "force-dynamic"`

---

## 📋 PROMPT 3: Create Health History Chart Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/health-history-chart.tsx`

**⚠️ NOTE:** Full code in `day-04.md` Task 2. Must:

1. **Install Chart.js:** `pnpm add chart.js react-chartjs-2`
2. Register Chart.js components
3. Use `Line` chart from `react-chartjs-2`
4. Display response time trends for each component (last 20 checks)
5. Color code by component type

**Required imports:**

- `Chart as ChartJS`, `CategoryScale`, `LinearScale`, `PointElement`, `LineElement`, `Title`, `Tooltip`, `Legend` from `chart.js`
- `Line` from `react-chartjs-2`

---

## 📋 PROMPT 4: Create Health Log Table Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/health-log-table.tsx`

**⚠️ NOTE:** Full code in `day-04.md` Task 3. Must:

- Use Shadcn Table components
- Display: Component, Status (Badge), Response Time, Checked At, Error Message
- Show badges with correct variants (default/secondary/destructive) based on status

---

## 📋 PROMPT 5: Create Component Detail Page

**🚨 STRICT TASK:**

Create a new file exactly at: `app/(dashboard)/dashboard/admin/health/[component]/page.tsx`

**⚠️ NOTE:** Full code in `day-04.md` Task 5. Must:

- Server Component with dynamic route `[component]`
- Fetch logs for specific component (last 7 days)
- Calculate stats: uptime %, avg response time, total checks, status distribution
- Display recent checks in a card

---

## ✅ FINAL VERIFICATION CHECKLIST

- [ ] **Task 1:** `components/admin/auto-refresh-wrapper.tsx` auto-refreshes every 60s
- [ ] **Task 2:** `app/(dashboard)/dashboard/admin/health/page.tsx` displays health history
- [ ] **Task 3:** `components/admin/health-history-chart.tsx` displays charts (Chart.js installed)
- [ ] **Task 4:** `components/admin/health-log-table.tsx` displays logs table
- [ ] **Task 5:** `app/(dashboard)/dashboard/admin/health/[component]/page.tsx` shows component details
- [ ] **Chart.js:** `pnpm add chart.js react-chartjs-2` completed
- [ ] **TypeScript:** No type errors
- [ ] **Auto-refresh:** Works correctly with countdown timer

---

## 🚨 STRICT RULES

1. **DO NOT skip cleanup** - `useEffect` MUST return cleanup function
2. **DO NOT skip dependencies** - Include all dependencies in `useEffect` array
3. **DO NOT hardcode intervals** - Use `intervalSeconds` prop
4. **DO NOT skip Chart.js registration** - Must register all required components
5. **DO NOT skip error handling** - Handle empty data cases

**⚠️ ANY deviation is considered an error.**

---

**🎉 Ready for Day 5 → Inngest Auto-Monitoring**
