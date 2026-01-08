"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Home, ArrowLeft } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";

export default function RootNotFound() {
  const t = useTranslations("errors");

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* Logo */}
        <div className="flex justify-center">
          <Image
            src="/nnh-logo.png"
            alt="NNH Logo"
            width={64}
            height={64}
            className="opacity-80"
          />
        </div>

        {/* 404 Content */}
        <div className="space-y-4">
          <h1 className="text-9xl font-bold gradient-text-orange">404</h1>
          <h2 className="text-3xl font-bold text-foreground">
            {t("page_not_found")}
          </h2>
          <p className="text-xl text-muted-foreground max-w-md mx-auto">
            {t("page_not_found_description")}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="gap-2 gradient-orange">
            <Link href="/">
              <Home className="w-5 h-5" />
              {t("go_to_home")}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="gap-2"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="w-5 h-5" />
            {t("go_back")}
          </Button>
        </div>

        {/* Quick Links */}
        <Card className="border border-primary/20 glass mt-8">
          <CardHeader>
            <CardTitle className="text-lg">{t("quick_links")}</CardTitle>
            <CardDescription>{t("navigate_to_common_pages")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link
                href="/dashboard"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {t("link_dashboard")}
              </Link>
              <Link
                href="/dashboard/locations"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {t("link_locations")}
              </Link>
              <Link
                href="/dashboard/analytics"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {t("link_analytics")}
              </Link>
              <Link
                href="/dashboard/settings"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {t("link_settings")}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
