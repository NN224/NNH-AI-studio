"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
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
  Filler,
  type ChartOptions,
} from "chart.js";
import { logError } from "@/lib/logger";
import { formatLocaleDate } from "@/lib/utils";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

interface RevenueLineChartProps {
  period: string;
}

interface ChartData {
  date: string;
  subscriptions: number;
  revenue: number;
}

export function RevenueLineChart({
  period,
}: RevenueLineChartProps): React.JSX.Element {
  const locale = useLocale();
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData(): Promise<void> {
      setLoading(true);
      try {
        // Calculate date range based on period
        const endDate = new Date();
        let startDate = new Date();

        switch (period) {
          case "7d":
            startDate.setDate(endDate.getDate() - 7);
            break;
          case "30d":
            startDate.setDate(endDate.getDate() - 30);
            break;
          case "90d":
            startDate.setDate(endDate.getDate() - 90);
            break;
          case "1y":
            startDate.setFullYear(endDate.getFullYear() - 1);
            break;
          case "all":
            startDate = new Date("2000-01-01");
            break;
        }

        const response = await fetch("/api/admin/revenue/by-period", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            groupBy: period === "1y" || period === "all" ? "month" : "day",
          }),
        });

        if (response.ok) {
          const result = await response.json();
          setData((result.data as ChartData[] | undefined) ?? []);
        }
      } catch (error) {
        logError("Failed to fetch revenue data:", error);
      } finally {
        setLoading(false);
      }
    }

    void fetchData();
  }, [period]);

  if (loading) {
    return (
      <div className="h-[300px] flex items-center justify-center">
        <p className="text-muted-foreground">Loading chart...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center">
        <p className="text-muted-foreground">No revenue data available</p>
      </div>
    );
  }

  const chartData = {
    labels: data.map((item) => {
      return formatLocaleDate(item.date, locale, {
        month: "short",
        day: "numeric",
      });
    }),
    datasets: [
      {
        label: "Revenue",
        data: data.map((item) => item.revenue),
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: function (context): string {
            const value = context.parsed.y;
            if (typeof value === "number") {
              return `Revenue: $${value.toFixed(2)}`;
            }
            return `Revenue: $0.00`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function (value): string {
            return "$" + value;
          },
        },
      },
    },
  };

  return (
    <div className="h-[300px]">
      <Line data={chartData} options={options} />
    </div>
  );
}
