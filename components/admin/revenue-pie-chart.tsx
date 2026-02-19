"use client";

import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

interface RevenueByPlan {
  tier: string;
  subscriptions: number;
  revenue: number;
  percentage: number;
}

interface RevenuePieChartProps {
  data: RevenueByPlan[];
}

export function RevenuePieChart({
  data,
}: RevenuePieChartProps): React.JSX.Element {
  if (data === null || data === undefined || data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center">
        <p className="text-muted-foreground">No subscription data available</p>
      </div>
    );
  }

  const chartData = {
    labels: data.map(
      (item) => item.tier.charAt(0).toUpperCase() + item.tier.slice(1),
    ),
    datasets: [
      {
        data: data.map((item) => item.revenue),
        backgroundColor: [
          "rgba(59, 130, 246, 0.8)",
          "rgba(16, 185, 129, 0.8)",
          "rgba(249, 115, 22, 0.8)",
          "rgba(168, 85, 247, 0.8)",
        ],
        borderColor: [
          "rgb(59, 130, 246)",
          "rgb(16, 185, 129)",
          "rgb(249, 115, 22)",
          "rgb(168, 85, 247)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
      },
      tooltip: {
        callbacks: {
          label: function (context: {
            label?: string;
            parsed?: number;
            dataIndex: number;
          }): string {
            const label = context.label ?? "";
            const value = context.parsed ?? 0;
            const percentage = data[context.dataIndex]?.percentage ?? 0;
            return `${label}: $${value.toFixed(2)} (${percentage.toFixed(1)}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="h-[300px] flex items-center justify-center">
      <Pie data={chartData} options={options} />
    </div>
  );
}
