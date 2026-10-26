"use client";

import { Translate, PlanFeature } from "./pricing-content-shared";
import { FeatureList } from "./feature-list";

interface SimplePlanCardProps {
  name: string;
  description: string;
  price: string;
  features: PlanFeature[];
  cta: React.ReactNode;
  t?: Translate;
}

/** Free and Agency columns: name, price, text, features, then the button at the bottom. */
export function SimplePlanCard({
  name,
  description,
  price,
  features,
  cta,
  t,
}: SimplePlanCardProps): React.ReactElement {
  return (
    <>
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground">
        {name}
      </h3>
      <p className="text-5xl font-semibold tracking-tight text-foreground">
        {price}
      </p>
      <p className="text-sm text-muted-foreground">{description}</p>
      <div className="my-2 flex-1">
        <FeatureList features={features} t={t} />
      </div>
      {cta}
    </>
  );
}
