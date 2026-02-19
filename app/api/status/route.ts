import { NextResponse } from "next/server";

// UptimeRobot API Types
interface UptimeRobotMonitor {
  id: number;
  friendly_name: string;
  url: string;
  type: number;
  status: number; // 0=paused, 1=not checked, 2=up, 8=seems down, 9=down
  all_time_uptime_ratio: string;
  average_response_time: string;
  custom_uptime_ranges?: string;
  logs?: {
    type: number;
    datetime: number;
    duration: number;
    reason?: { code: string; detail: string };
  }[];
}

interface UptimeRobotResponse {
  stat: string;
  error?: { message: string };
  monitors?: UptimeRobotMonitor[];
}

// Default monitors when API is not configured or returns no data
const defaultMonitors = [
  {
    id: 1,
    name: "API Services",
    status: "operational" as const,
    uptime: { day: "100.00", week: "99.99", month: "99.95", allTime: "99.90" },
    responseTime: 145,
    incidents: [],
  },
  {
    id: 2,
    name: "Web Application",
    status: "operational" as const,
    uptime: { day: "100.00", week: "100.00", month: "99.98", allTime: "99.95" },
    responseTime: 89,
    incidents: [],
  },
  {
    id: 3,
    name: "Database",
    status: "operational" as const,
    uptime: { day: "100.00", week: "100.00", month: "99.99", allTime: "99.97" },
    responseTime: 23,
    incidents: [],
  },
  {
    id: 4,
    name: "Authentication",
    status: "operational" as const,
    uptime: { day: "100.00", week: "100.00", month: "99.99", allTime: "99.99" },
    responseTime: 67,
    incidents: [],
  },
];

// Map UptimeRobot status to our status
function mapStatus(
  status: number,
): "operational" | "degraded" | "down" | "maintenance" {
  switch (status) {
    case 2:
      return "operational";
    case 8:
      return "degraded";
    case 9:
      return "down";
    case 0:
      return "maintenance";
    default:
      return "operational";
  }
}

export async function GET(): Promise<NextResponse> {
  try {
    const apiKey = process.env.UPTIME_ROBOT_API_KEY;

    // If no API key, return default operational status
    if ((apiKey ?? "").trim() === "") {
      return NextResponse.json({
        status: "operational",
        lastUpdated: new Date().toISOString(),
        summary: {
          activeIncidents: 0,
          avgResponseTime: 81,
          uptime90d: "99.95",
        },
        monitors: defaultMonitors,
        isDemo: true,
      });
    }

    // Fetch monitors from UptimeRobot
    const response = await fetch("https://api.uptimerobot.com/v2/getMonitors", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: apiKey,
        format: "json",
        logs: 1,
        logs_limit: 10,
        custom_uptime_ranges: "1-7-30-90", // 1 day, 7 days, 30 days, 90 days
        response_times: 1,
        response_times_limit: 1,
      }),
      next: { revalidate: 60 }, // Cache for 60 seconds
    });

    if (!response.ok) {
      // Return default data on API failure
      return NextResponse.json({
        status: "operational",
        lastUpdated: new Date().toISOString(),
        summary: {
          activeIncidents: 0,
          avgResponseTime: 81,
          uptime90d: "99.95",
        },
        monitors: defaultMonitors,
        isDemo: true,
      });
    }

    const data: UptimeRobotResponse = await response.json();

    // If API returns error or no monitors, use defaults
    if (data.stat !== "ok" || (data.monitors ?? []).length === 0) {
      return NextResponse.json({
        status: "operational",
        lastUpdated: new Date().toISOString(),
        summary: {
          activeIncidents: 0,
          avgResponseTime: 81,
          uptime90d: "99.95",
        },
        monitors: defaultMonitors,
        isDemo: true,
      });
    }

    // Transform the data (data.monitors is defined here due to check above)
    const monitors = (data.monitors ?? []).map((monitor) => {
      const uptimeRanges = monitor.custom_uptime_ranges?.split("-") ?? [];

      return {
        id: monitor.id,
        name: monitor.friendly_name,
        status: mapStatus(monitor.status),
        uptime: {
          day: parseFloat(
            uptimeRanges[0] || monitor.all_time_uptime_ratio,
          ).toFixed(2),
          week: parseFloat(
            uptimeRanges[1] || monitor.all_time_uptime_ratio,
          ).toFixed(2),
          month: parseFloat(
            uptimeRanges[2] || monitor.all_time_uptime_ratio,
          ).toFixed(2),
          allTime: parseFloat(
            uptimeRanges[3] || monitor.all_time_uptime_ratio,
          ).toFixed(2),
        },
        responseTime: Number(monitor.average_response_time ?? 0) || 0,
        incidents:
          monitor.logs
            ?.filter((log) => log.type === 1) // Type 1 = down
            .slice(0, 5)
            .map((log) => ({
              datetime: new Date(log.datetime * 1000).toISOString(),
              duration: log.duration,
              reason: log.reason?.detail ?? "Unknown",
            })) || [],
      };
    });

    // Calculate overall status
    const allOperational = monitors.every((m) => m.status === "operational");
    const hasDown = monitors.some((m) => m.status === "down");
    const hasDegraded = monitors.some((m) => m.status === "degraded");

    const overallStatus = hasDown
      ? "down"
      : hasDegraded
        ? "degraded"
        : allOperational
          ? "operational"
          : "degraded";

    // Calculate average response time
    const avgResponseTime = Math.round(
      monitors.reduce((acc, m) => acc + m.responseTime, 0) / monitors.length,
    );

    // Calculate average uptime (90 days)
    const avgUptime =
      monitors.reduce((acc, m) => acc + parseFloat(m.uptime.allTime), 0) /
      monitors.length;

    // Count active incidents (from last 24 hours)
    const activeIncidents = monitors.reduce(
      (acc, m) =>
        acc +
        m.incidents.filter((i) => {
          const incidentDate = new Date(i.datetime);
          const now = new Date();
          return now.getTime() - incidentDate.getTime() < 24 * 60 * 60 * 1000;
        }).length,
      0,
    );

    return NextResponse.json({
      status: overallStatus,
      lastUpdated: new Date().toISOString(),
      summary: {
        activeIncidents,
        avgResponseTime,
        uptime90d: avgUptime.toFixed(2),
      },
      monitors,
    });
  } catch {
    // Return default data on any error
    return NextResponse.json({
      status: "operational",
      lastUpdated: new Date().toISOString(),
      summary: {
        activeIncidents: 0,
        avgResponseTime: 81,
        uptime90d: "99.95",
      },
      monitors: defaultMonitors,
      isDemo: true,
    });
  }
}
