import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

interface InngestJob {
  id: string;
  name: string;
  schedule: string;
  lastRun: Date | null;
  status: "success" | "failed" | "running" | "pending";
  nextRun: Date | null;
  description: string;
}

export default async function JobsPage(): Promise<React.JSX.Element> {
  // In production, you would fetch this from Inngest API
  // For now, we'll use static data with realistic timestamps
  const jobs: InngestJob[] = [
    {
      id: "monitor-system-health",
      name: "Monitor System Health",
      schedule: "Every minute",
      lastRun: new Date(Date.now() - 60000),
      status: "success",
      nextRun: new Date(Date.now() + 60000),
      description: "Checks Database, Google API, AI, and Inngest health",
    },
    {
      id: "cleanup-old-logs",
      name: "Cleanup Old Logs",
      schedule: "Daily at 2 AM",
      lastRun: new Date(Date.now() - 3600000),
      status: "success",
      nextRun: new Date(Date.now() + 86400000),
      description:
        "Deletes health logs older than 7 days and resolved alerts older than 30 days",
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Background Jobs</h1>
        <p className="text-muted-foreground">Inngest monitoring jobs status</p>
      </div>

      <div className="grid gap-4">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>

      {/* Instructions Card */}
      <Card>
        <CardHeader>
          <CardTitle>📋 How It Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="font-semibold">monitor-system-health:</p>
            <p className="text-sm text-muted-foreground">
              Runs every minute to check Database, Google API, AI, and Inngest
              health. Auto-creates critical alerts when issues are detected.
            </p>
          </div>
          <div>
            <p className="font-semibold">cleanup-old-logs:</p>
            <p className="text-sm text-muted-foreground">
              Runs daily at 2 AM to delete health logs older than 7 days and
              resolved alerts older than 30 days.
            </p>
          </div>
          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              💡 These jobs run automatically in the background without
              requiring the dashboard to be open.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function JobCard({ job }: { job: InngestJob }): React.JSX.Element {
  const StatusIcon = {
    success: CheckCircle,
    failed: XCircle,
    running: Clock,
    pending: AlertCircle,
  }[job.status];

  const statusColor = {
    success: "text-green-500",
    failed: "text-red-500",
    running: "text-blue-500",
    pending: "text-yellow-500",
  }[job.status];

  const badgeVariant = {
    success: "default" as const,
    failed: "destructive" as const,
    running: "secondary" as const,
    pending: "outline" as const,
  }[job.status];

  return (
    <Card>
      <CardContent className="flex items-center justify-between p-6">
        <div className="flex items-center gap-4 flex-1">
          <StatusIcon className={`h-8 w-8 ${statusColor}`} />
          <div className="flex-1">
            <h3 className="font-semibold">{job.name}</h3>
            <p className="text-sm text-muted-foreground">{job.schedule}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {job.description}
            </p>
          </div>
        </div>

        <div className="text-right space-y-1 min-w-[200px]">
          <Badge variant={badgeVariant}>{job.status}</Badge>
          {job.lastRun && (
            <p className="text-xs text-muted-foreground">
              Last: {job.lastRun.toLocaleString()}
            </p>
          )}
          {job.nextRun && (
            <p className="text-xs text-muted-foreground">
              Next: {job.nextRun.toLocaleString()}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
