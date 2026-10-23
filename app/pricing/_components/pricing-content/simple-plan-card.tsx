"use client";

import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Translate, cardVariants, PlanFeature } from "./pricing-content-shared";
import { FeatureList } from "./feature-list";
import { PlanIcon } from "./plan-icon";

// ============================================================================
// Free & Agency cards
// ============================================================================
interface SimplePlanCardProps {
  icon: React.ElementType;
  name: string;
  description: string;
  price: string;
  features: PlanFeature[];
  cta: React.ReactNode;
  t?: Translate;
}

export function SimplePlanCard({
  icon,
  name,
  description,
  price,
  features,
  cta,
  t,
}: SimplePlanCardProps): React.ReactElement {
  return (
    <motion.div variants={cardVariants} className="h-full">
      <Card className="relative h-full flex flex-col transition-all duration-300 border-border hover:border-muted-foreground/30 bg-card">
        <CardHeader className="pb-4">
          <PlanIcon icon={icon} accent={false} />
          <CardTitle className="text-xl font-semibold">{name}</CardTitle>
          <CardDescription className="text-sm">{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
          <div className="mb-6">
            <span className="text-4xl font-bold">{price}</span>
          </div>
          <Separator className="mb-6" />
          <FeatureList features={features} accent={false} t={t} />
        </CardContent>
        <CardFooter className="pt-4">{cta}</CardFooter>
      </Card>
    </motion.div>
  );
}
