"use client";

import { useMemo, useEffect } from "react";
import { useLocale } from "next-intl";
import { getBcp47Locale } from "@/lib/i18n/locale";
import { motion, useSpring, useTransform } from "framer-motion";

// ============================================================================
// Helper Components
// ============================================================================

/** Animated number counter with spring physics */
export function AnimatedNumber({
  value,
}: {
  value: number;
}): React.JSX.Element {
  const locale = useLocale();
  const spring = useSpring(0, {
    stiffness: 100,
    damping: 30,
  });

  const formatter = useMemo(
    () => new Intl.NumberFormat(getBcp47Locale(locale)),
    [locale],
  );

  const display = useTransform(spring, (latest) =>
    formatter.format(Math.floor(latest)),
  );

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.div className="text-xl sm:text-2xl lg:text-3xl font-bold tabular-nums mb-0.5 sm:mb-1">
      {display}
    </motion.div>
  );
}
