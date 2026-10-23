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
            <a
              key={i}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                variant="outline"
                className="w-full h-12 justify-between"
              >
                <div className="flex items-center gap-2">
                  <link.icon className="h-4 w-4" />
                  <span className="text-sm">{link.title}</span>
                </div>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </Button>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
