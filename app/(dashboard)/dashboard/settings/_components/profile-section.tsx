"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { User, Camera, X, Loader2, Check, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  getAccountProfileAction,
  updateAccountProfile,
  updateAvatarAction,
  removeAvatarAction,
} from "@/app/actions/account-profile";
import { logError } from "@/lib/logger";

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

type MaybeActionState<T> = T | { success: boolean; data?: T; error?: string };

function unwrapResult<T>(result: MaybeActionState<T>, fallbackError: string): T {
  if (result && typeof result === "object" && "success" in result) {
    const actionResult = result as { success: boolean; data?: T; error?: string };
    if (!actionResult.success) throw new Error(actionResult.error || fallbackError);
    return actionResult.data as T;
  }
  return result as T;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (): void => {
      const res = reader.result;
      if (typeof res === "string") {
        resolve(res.includes(",") ? res.split(",")[1] ?? res : res);
      } else {
        reject(new Error("Failed to read file"));
      }
    };
    reader.onerror = (err): void => reject(err);
  });

export function ProfileSection({
  onProfileLoaded,
}: {
  onProfileLoaded?: (profile: ProfileData) => void;
}): React.JSX.Element {
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadProfile(): Promise<void> {
      try {
        const result = await getAccountProfileAction();
        const data = unwrapResult<ProfileData>(result, tCommon("action_failed"));
        if (!cancelled && data) {
          setFirstName(data.firstName ?? "");
          setLastName(data.lastName ?? "");
          setEmail(data.email ?? "");
          setAvatarUrl(data.avatarUrl ?? null);
          onProfileLoaded?.(data);
        }
      } catch (err) {
        logError("Failed to load account profile:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void loadProfile();
    return (): void => { cancelled = true; };
  }, [onProfileLoaded, tCommon]);

  const handleSaveProfile = async (): Promise<void> => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const result = await updateAccountProfile({ firstName, lastName });
      unwrapResult(result, tCommon("action_failed"));
      setSaveSuccess(true);
      toast.success(t("profile_saved"));
      onProfileLoaded?.({ firstName, lastName, email, avatarUrl });
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("please_try_again");
      logError("Failed to save profile:", err);
      toast.error(t("profile_save_failed"), { description: msg });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast.error(t("invalid_file_type"), { description: t("upload_image_only") });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("file_too_large"), { description: t("max_file_size") });
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const base64Data = await fileToBase64(file);
      const mimeType = file.type as "image/jpeg" | "image/png" | "image/webp";
      const result = await updateAvatarAction({ base64Data, mimeType });
      const data = unwrapResult<{ avatarUrl: string }>(result, tCommon("action_failed"));
      const newUrl = data?.avatarUrl ?? null;
      setAvatarUrl(newUrl);
      onProfileLoaded?.({ firstName, lastName, email, avatarUrl: newUrl });
      toast.success(t("avatar_updated"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("please_try_again");
      logError("Failed to upload avatar:", err);
      toast.error(t("upload_failed"), { description: msg });
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = async (): Promise<void> => {
    try {
      const result = await removeAvatarAction();
      unwrapResult<{ removed: boolean }>(result, tCommon("action_failed"));
      setAvatarUrl(null);
      onProfileLoaded?.({ firstName, lastName, email, avatarUrl: null });
      toast.success(t("avatar_removed"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("please_try_again");
      logError("Failed to remove avatar:", err);
      toast.error(t("upload_failed"), { description: msg });
    }
  };

  return (
    <section id="profile" className="space-y-5">
      <div>
        <h2 className="text-lg font-medium text-white tracking-tight">{t("profile")}</h2>
        <p className="text-sm text-zinc-500 mt-0.5">{t("profile_desc")}</p>
      </div>

      <div className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/30 border border-white/5">
        <div className="relative group">
          <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-white font-medium border border-white/10 overflow-hidden">
            {avatarUrl ? (
              <img src={avatarUrl} alt={tCommon("avatar_alt")} className="w-full h-full object-cover" />
            ) : firstName ? (
              <span className="text-xl">{firstName.charAt(0)}{lastName.charAt(0)}</span>
            ) : (
              <User className="w-7 h-7 text-zinc-400" />
            )}
          </div>
          {isUploadingAvatar && (
            <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-white" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-white mb-1">{t("profile_photo")}</h3>
          <p className="text-xs text-zinc-500 mb-2">{t("photo_format_hint")}</p>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleAvatarUpload(e)}
              className="hidden"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingAvatar || isLoading}
            >
              <Camera className="w-3.5 h-3.5" />
              {avatarUrl ? t("change") : t("upload")}
            </Button>
            {avatarUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleRemoveAvatar()}
                className="text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
              >
                <X className="w-3.5 h-3.5" />
                {t("remove")}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
            {t("first_name")}
          </label>
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder={t("placeholder_first_name")}
            disabled={isLoading}
            className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
            {t("last_name")}
          </label>
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder={t("placeholder_last_name")}
            disabled={isLoading}
            className="w-full bg-zinc-900 border border-white/10 hover:border-white/20 rounded-lg px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all disabled:opacity-50"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">
            {t("email_address")}
          </label>
          <div className="relative">
            <input
              type="email"
              value={email}
              readOnly
              disabled
              className="w-full bg-zinc-900/50 border border-white/5 rounded-lg px-3.5 py-2 text-sm text-zinc-500 cursor-not-allowed pe-10"
            />
            <div className="absolute inset-y-0 end-0 pe-3 flex items-center pointer-events-none">
              <Lock className="h-3.5 w-3.5 text-zinc-600" />
            </div>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">{t("email_hint")}</p>
        </div>
      </div>

      <div className="pt-3 flex justify-end border-t border-white/5">
        <Button
          onClick={() => void handleSaveProfile()}
          isLoading={isSaving}
          loadingText={t("saving")}
          disabled={isLoading}
        >
          {saveSuccess ? (
            <>
              <Check className="h-4 w-4" />
              {t("saved")}
            </>
          ) : (
            t("save_changes")
          )}
        </Button>
      </div>
    </section>
  );
}
