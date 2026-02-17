interface DailySummaryEmailProps {
  date: Date;
  stats: {
    totalChecks: number;
    healthyChecks: number;
    warningChecks: number;
    criticalChecks: number;
    avgResponseTime: number;
  };
  newUsers: number;
  newReviews: number;
  alerts: Array<{
    component: string;
    message: string;
    severity: string;
  }>;
}

export function dailySummaryEmail({
  date,
  stats,
  newUsers,
  newReviews,
  alerts,
}: DailySummaryEmailProps): string {
  const uptime = ((stats.healthyChecks / stats.totalChecks) * 100).toFixed(1);
  const statusEmoji =
    stats.criticalChecks > 0 ? "🔴" : stats.warningChecks > 0 ? "🟡" : "✅";

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
    .stat-card { background: white; padding: 15px; border-radius: 8px; text-align: center; }
    .stat-value { font-size: 32px; font-weight: bold; color: #667eea; margin: 10px 0; }
    .stat-label { font-size: 14px; color: #6b7280; }
    .alert-item { padding: 10px; border-bottom: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">${statusEmoji} Daily System Report</h1>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">${date.toLocaleDateString()}</p>
    </div>
    
    <div class="content">
      <h2>System Health</h2>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">Uptime</div>
          <div class="stat-value">${uptime}%</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avg Response</div>
          <div class="stat-value">${Math.round(stats.avgResponseTime)}ms</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Healthy Checks</div>
          <div class="stat-value" style="color: #10b981;">${stats.healthyChecks}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Issues</div>
          <div class="stat-value" style="color: #ef4444;">${stats.criticalChecks + stats.warningChecks}</div>
        </div>
      </div>
      
      <h2>Activity</h2>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">New Users</div>
          <div class="stat-value">${newUsers}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">New Reviews</div>
          <div class="stat-value">${newReviews}</div>
        </div>
      </div>
      
      ${
        alerts.length > 0
          ? `
      <h2 style="color: #ef4444;">⚠️ Alerts (${alerts.length})</h2>
      <div style="background: white; padding: 15px; border-radius: 8px;">
        ${alerts
          .map(
            (alert) => `
          <div class="alert-item">
            <strong>${alert.component}:</strong> ${alert.message}
            <span style="color: ${alert.severity === "critical" ? "#ef4444" : "#f59e0b"};">
              (${alert.severity})
            </span>
          </div>
        `,
          )
          .join("")}
      </div>
      `
          : '<p style="color: #10b981; font-size: 18px; text-align: center; padding: 20px;">✅ No alerts today!</p>'
      }
      
      <p style="margin-top: 30px; text-align: center;">
        <a href="${(process.env.NEXT_PUBLIC_APP_URL ?? "") !== "" ? (process.env.NEXT_PUBLIC_APP_URL ?? "") : "https://app.nnh.ae"}/dashboard/admin" 
           style="display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
          View Full Dashboard
        </a>
      </p>
    </div>
  </div>
</body>
</html>
  `;
}
