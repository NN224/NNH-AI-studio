"use client";

import type React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { PickerAccountSection } from "@/app/actions/profile-picker";
import {
  isProfileSelectable,
  type PickerProfile,
} from "@/lib/locations/profile-picker";

interface ProfilePickerAccountProps {
  section: PickerAccountSection;
  /** Chosen Google location id -> account it was chosen from. */
  selection: Readonly<Record<string, string>>;
  liveSelected: number;
  room: number | null;
  onToggle: (accountId: string, googleLocationId: string) => void;
}

const NOTE = "text-xs text-ui-7";

function StateBadge({
  profile,
}: {
  profile: PickerProfile;
}): React.JSX.Element | null {
  const t = useTranslations("profile_picker");
  if (profile.state !== "available") {
    return <Badge variant="outline">{t(`state_${profile.state}`)}</Badge>;
  }
  return profile.isLive ? null : (
    <Badge variant="outline">{t("state_not_live")}</Badge>
  );
}

function ProfileRow({
  accountId,
  profile,
  checked,
  enabled,
  onToggle,
}: {
  accountId: string;
  profile: PickerProfile;
  checked: boolean;
  enabled: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  const t = useTranslations("profile_picker");
  const id = `pick-${accountId}-${profile.googleLocationId}`;
  return (
    <li>
      <label
        htmlFor={id}
        className={cn(
          "flex items-start gap-3 p-3",
          enabled ? "cursor-pointer hover:bg-ui-2" : "opacity-60",
        )}
      >
        <Checkbox
          id={id}
          className="mt-0.5"
          checked={checked || profile.state === "imported"}
          disabled={!enabled}
          onCheckedChange={onToggle}
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words text-sm font-medium text-ui-12">
              {profile.title}
            </span>
            <StateBadge profile={profile} />
          </div>
          {profile.address !== null && (
            <p className={NOTE}>
              <bdi>{profile.address}</bdi>
            </p>
          )}
          {profile.category !== null && (
            <p className="text-xs text-ui-6">
              <bdi>{profile.category}</bdi>
            </p>
          )}
          {!profile.isLive && profile.state === "available" && (
            <p className="text-xs text-ui-6">{t("not_live_note")}</p>
          )}
        </div>
      </label>
    </li>
  );
}

function AccountError({
  error,
}: {
  error: "reconnect" | "failed";
}): React.JSX.Element {
  const t = useTranslations("profile_picker");
  return (
    <p className={cn(NOTE, "text-warning")}>
      {t(`error_${error}`)}{" "}
      {error === "reconnect" && (
        <Link
          href="/dashboard/settings?tab=connected"
          className="font-medium underline underline-offset-4"
        >
          {t("open_settings")}
        </Link>
      )}
    </p>
  );
}

/** One connected Google account and the profiles Google lists for it. */
export function ProfilePickerAccount({
  section,
  selection,
  liveSelected,
  room,
  onToggle,
}: ProfilePickerAccountProps): React.JSX.Element {
  const t = useTranslations("profile_picker");
  const { result } = section;

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-ui-12">
        <bdi dir="ltr">{section.email}</bdi>
      </h3>
      {!result.ok ? (
        <AccountError error={result.error} />
      ) : result.profiles.length === 0 ? (
        <p className={NOTE}>{t("account_empty")}</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {result.profiles.map((profile) => {
            const checked = selection[profile.googleLocationId] !== undefined;
            return (
              <ProfileRow
                key={profile.googleLocationId}
                accountId={section.id}
                profile={profile}
                checked={checked}
                enabled={isProfileSelectable(profile, {
                  selected: checked,
                  liveSelected,
                  room,
                })}
                onToggle={() => onToggle(section.id, profile.googleLocationId)}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
