"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bell, Mail, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function AlertSettingsPage(): React.JSX.Element {
  const [criticalAlerts, setCriticalAlerts] = useState(true);
  const [warningAlerts, setWarningAlerts] = useState(true);
  const [dailySummary, setDailySummary] = useState(true);
  const [newEmail, setNewEmail] = useState("");

  const handleTestAlert = (): void => {
    toast.success("Test alert sent!", {
      description: "Check your inbox for a test email.",
    });
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Alert Settings</h1>
        <p className="text-muted-foreground">
          Configure how you receive alerts
        </p>
      </div>

      {/* Email Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Receive email alerts for system events
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Critical Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Immediate email for critical failures
              </p>
            </div>
            <Switch
              checked={criticalAlerts}
              onCheckedChange={setCriticalAlerts}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Warning Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Email for warnings and degraded performance
              </p>
            </div>
            <Switch
              checked={warningAlerts}
              onCheckedChange={setWarningAlerts}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Daily Summary</Label>
              <p className="text-sm text-muted-foreground">
                Receive daily summary at 8 AM
              </p>
            </div>
            <Switch checked={dailySummary} onCheckedChange={setDailySummary} />
          </div>
        </CardContent>
      </Card>

      {/* Additional Recipients */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Recipients</CardTitle>
          <CardDescription>
            Add more email addresses to receive alerts
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Addresses</Label>
            <div className="flex gap-2">
              <Input
                id="email"
                placeholder="email@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              <Button
                onClick={() => {
                  if (newEmail) {
                    toast.success("Email added", {
                      description: `${newEmail} will now receive alerts.`,
                    });
                    setNewEmail("");
                  }
                }}
              >
                Add
              </Button>
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            Current recipients: admin@nnh.ae, nnh.ai.studio@gmail.com
          </div>
        </CardContent>
      </Card>

      {/* Test Alert */}
      <Card>
        <CardHeader>
          <CardTitle>Test Alerts</CardTitle>
          <CardDescription>
            Send a test email to verify your settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={handleTestAlert}>
            <Bell className="h-4 w-4 mr-2" />
            Send Test Alert
          </Button>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          size="lg"
          onClick={() => {
            toast.success("Settings saved!", {
              icon: <Check className="h-4 w-4" />,
            });
          }}
        >
          <Check className="h-4 w-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </div>
  );
}
