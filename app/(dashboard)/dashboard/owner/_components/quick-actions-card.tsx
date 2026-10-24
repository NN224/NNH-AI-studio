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
            <Button
              key={i}
              asChild
              variant="outline"
              className="h-20 w-full flex-col gap-2"
            >
              <Link href={action.href}>
                <action.icon className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs">{t(action.titleKey)}</span>
              </Link>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
