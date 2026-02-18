"use client";

import type React from "react";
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

// Note: not-found pages may render outside the provider context in some cases,
// so we use hardcoded strings to ensure they always work
const notFoundStrings = {
  page_not_found: "Page Not Found",
  page_not_found_description:
    "The page you're looking for doesn't exist or has been moved.",
  go_to_home: "Go to Home",
  go_back: "Go Back",
  quick_links: "Quick Links",
  navigate_to_common_pages: "Navigate to common pages",
  link_dashboard: "Dashboard",
  link_locations: "Locations",
  link_analytics: "Analytics",
  link_settings: "Settings",
};

export default function RootNotFound(): React.ReactElement {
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
            {notFoundStrings.page_not_found}
          </h2>
          <p className="text-xl text-muted-foreground max-w-md mx-auto">
            {notFoundStrings.page_not_found_description}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="gap-2 gradient-orange">
            <Link href="/">
              <Home className="w-5 h-5" />
              {notFoundStrings.go_to_home}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="gap-2"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="w-5 h-5" />
            {notFoundStrings.go_back}
          </Button>
        </div>

        {/* Quick Links */}
        <Card className="border border-primary/20 glass mt-8">
          <CardHeader>
            <CardTitle className="text-lg">
              {notFoundStrings.quick_links}
            </CardTitle>
            <CardDescription>
              {notFoundStrings.navigate_to_common_pages}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link
                href="/dashboard"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {notFoundStrings.link_dashboard}
              </Link>
              <Link
                href="/dashboard/locations"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {notFoundStrings.link_locations}
              </Link>
              <Link
                href="/dashboard/analytics"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {notFoundStrings.link_analytics}
              </Link>
              <Link
                href="/dashboard/settings"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {notFoundStrings.link_settings}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
