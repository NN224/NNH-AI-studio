import { Suspense } from "react";
import { SettingsClient } from "./settings-client";
import { SettingsSkeleton } from "./_components/settings-skeleton";

export default function SettingsPage(): React.ReactElement {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsClient />
    </Suspense>
  );
}
