interface CriticalAlertEmailProps {
  component: string;
  message: string;
  details?: unknown;
  timestamp: Date;
}

export function criticalAlertEmail({
  component,
  message,
  details,
  timestamp,
}: CriticalAlertEmailProps): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #ef4444; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; }
    .badge { display: inline-block; padding: 4px 12px; background: #fecaca; color: #991b1b; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .details { background: white; padding: 15px; border-radius: 4px; margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">🚨 Critical Alert</h1>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">NNH AI Studio - System Alert</p>
    </div>
    
    <div class="content">
      <p><span class="badge">CRITICAL</span></p>
      <h2 style="margin-top: 15px;">${component}</h2>
      <p style="font-size: 16px;"><strong>${message}</strong></p>
      
      ${
        details !== null && details !== undefined && typeof details === "object"
          ? `
      <div class="details">
        <h3 style="margin-top: 0;">Details:</h3>
        <pre style="background: #f9fafb; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 12px;">${JSON.stringify(details, null, 2)}</pre>
      </div>
      `
          : ""
      }
      
      <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">
        <strong>Time:</strong> ${timestamp.toLocaleString()}
      </p>
      
      <p style="margin-top: 20px;">
        <a href="${(process.env.NEXT_PUBLIC_APP_URL ?? "") !== "" ? (process.env.NEXT_PUBLIC_APP_URL ?? "") : "https://app.nnh.ae"}/dashboard/admin" 
           style="display: inline-block; background: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
          View Dashboard
        </a>
      </p>
    </div>
    
    <div class="footer">
      <p>NNH AI Studio - Mission Control</p>
      <p>This is an automated alert. Do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `;
}
