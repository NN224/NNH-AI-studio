"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

type ThemeProviderProps = React.ComponentProps<typeof NextThemesProvider>;

const noopSubscribe = (): (() => void) => () => {};
// A light theme candidate (?theme=paper|glass, set before paint in app/layout.tsx) is light only:
// force next-themes to light so the stray `dark` class leaves <html>.
const readForcedTheme = (): string | undefined =>
  document.documentElement.dataset.mode === "light" ? "light" : undefined;

export function ThemeProvider({
  children,
  ...props
}: ThemeProviderProps): React.ReactElement {
  const forcedTheme = React.useSyncExternalStore(noopSubscribe, readForcedTheme, () => undefined);
  return (
    <NextThemesProvider {...props} forcedTheme={forcedTheme ?? props.forcedTheme}>
      {children}
    </NextThemesProvider>
  );
}
