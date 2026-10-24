import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "next-intl";
import { externalLinks } from "./external-links";

export function ExternalLinksCard(): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("external_services")}</CardTitle>
        <CardDescription>{t("external_services_desc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {externalLinks.map((link, i) => (
            <Button
              key={i}
              asChild
              variant="outline"
              className="h-12 w-full justify-between"
            >
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                <span className="flex items-center gap-2">
                  <link.icon className="h-4 w-4" />
                  <span className="text-sm">{link.title}</span>
                </span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
