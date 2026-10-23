import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { IntegrationStatus } from "@/app/actions/owner/owner-health";
import { categoryConfig } from "./category-config";
import { IntegrationCard } from "./integration-card";
import { IntegrationCardLarge } from "./integration-card-large";

interface IntegrationsCategoryTabsProps {
  grouped: Record<string, IntegrationStatus[]>;
}

export function IntegrationsCategoryTabs({
  grouped,
}: IntegrationsCategoryTabsProps): React.ReactElement {
  return (
    <Tabs defaultValue="all" className="space-y-4">
      <TabsList>
        <TabsTrigger value="all">All Services</TabsTrigger>
        {Object.entries(grouped).map(([category]) => (
          <TabsTrigger key={category} value={category} className="gap-1">
            {categoryConfig[category as keyof typeof categoryConfig]?.icon}
            {categoryConfig[category as keyof typeof categoryConfig]?.label ||
              category}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="all">
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, integrations]) => (
            <Card key={category}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${categoryConfig[category as keyof typeof categoryConfig]?.bgColor}`}
                    >
                      {
                        categoryConfig[
                          category as keyof typeof categoryConfig
                        ]?.icon
                      }
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {categoryConfig[
                          category as keyof typeof categoryConfig
                        ]?.label || category}
                      </CardTitle>
                      <CardDescription>
                        {
                          categoryConfig[
                            category as keyof typeof categoryConfig
                          ]?.description
                        }
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {categoryConfig[
                      category as keyof typeof categoryConfig
                    ]?.links.map((link, i) => (
                      <a
                        key={i}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                      >
                        {link.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {integrations.map((integration) => (
                    <IntegrationCard
                      key={integration.id}
                      integration={integration}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      {Object.entries(grouped).map(([category, integrations]) => (
        <TabsContent key={category} value={category}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${categoryConfig[category as keyof typeof categoryConfig]?.bgColor}`}
                  >
                    {
                      categoryConfig[
                        category as keyof typeof categoryConfig
                      ]?.icon
                    }
                  </div>
                  <div>
                    <CardTitle>
                      {categoryConfig[
                        category as keyof typeof categoryConfig
                      ]?.label || category}
                    </CardTitle>
                    <CardDescription>
                      {
                        categoryConfig[
                          category as keyof typeof categoryConfig
                        ]?.description
                      }
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {categoryConfig[
                    category as keyof typeof categoryConfig
                  ]?.links.map((link, i) => (
                    <a
                      key={i}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="outline" size="sm">
                        {link.label}
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </Button>
                    </a>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4">
                {integrations.map((integration) => (
                  <IntegrationCardLarge
                    key={integration.id}
                    integration={integration}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      ))}
    </Tabs>
  );
}
