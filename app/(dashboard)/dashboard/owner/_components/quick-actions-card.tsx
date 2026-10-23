import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "next-intl";
import { quickActions } from "./quick-actions";

export function QuickActionsCard(): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("quick_actions")}</CardTitle>
        <CardDescription>{t("quick_actions_desc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {quickActions.map((action, i) => (
            <Link key={i} href={action.href}>
              <Button
                variant="outline"
                className="w-full h-20 flex-col gap-2 hover:border-primary"
              >
                <action.icon className={`h-5 w-5 ${action.color}`} />
                <span className="text-xs">{t(action.titleKey)}</span>
              </Button>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
