"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Eye, EyeOff, Check, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { updatePasswordAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import {
  LoadingButton,
  PasswordStrength,
  FieldErrors,
  type TranslateFn,
} from "./auth-components";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { logError } from "@/lib/logger";

function createResetPasswordSchema(
  t: TranslateFn,
): z.ZodObject<{ password: z.ZodString; confirmPassword: z.ZodString }> {
  return z
    .object({
      password: z
        .string()
        .min(8, t("validation_password_min_8"))
        .regex(/[A-Z]/, t("validation_password_uppercase"))
        .regex(/[0-9]/, t("validation_password_number")),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation_passwords_dont_match"),
      path: ["confirmPassword"],
    });
}

type ResetPasswordFormData = z.infer<
  ReturnType<typeof createResetPasswordSchema>
>;

export function ResetPasswordForm(): React.JSX.Element {
  const t = useTranslations("auth");
  const [passwordReset, setPasswordReset] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [verificationError, setVerificationError] = useState<string | null>(
    null,
  );
  const router = useRouter();

  // Handle the password reset token from Supabase
  useEffect(() => {
    const handlePasswordResetToken = async (): Promise<void> => {
      const supabase = createClient();

      // Check if there's a hash fragment with the recovery token
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get("access_token");
      const type = hashParams.get("type");

      if (type === "recovery" && accessToken !== null && accessToken !== "") {
        // Supabase should automatically handle the session from the hash
        // We just need to verify we have a valid session
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error || !session) {
          logError("Failed to establish session from recovery token:", error);
          setVerificationError(
            t("reset_link_expired") ||
              "This reset link has expired or is invalid. Please request a new one.",
          );
          setIsVerifying(false);
          return;
        }

        // Clear the hash from URL for cleaner look
        window.history.replaceState(null, "", window.location.pathname);
        setIsVerifying(false);
      } else {
        // No recovery token - check if we have an existing session (user might have refreshed)
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          // No session and no recovery token - redirect to forgot password
          setVerificationError(
            t("reset_link_invalid") ||
              "Invalid reset link. Please request a new password reset.",
          );
          setIsVerifying(false);
          return;
        }

        setIsVerifying(false);
      }
    };

    void handlePasswordResetToken();
  }, [t]);

  const {
    execute,
    isPending,
    error: actionError,
    fieldErrors,
  } = useServerAction(updatePasswordAction, {
    onSuccess: () => {
      setPasswordReset(true);
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const resetPasswordSchema = createResetPasswordSchema(t);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
  });

  const password = watch("password", "");

  const onSubmit = async (data: ResetPasswordFormData): Promise<void> => {
    await execute({ password: data.password });
  };

  return (
    <>
      {/* Header */}
      <div className="mb-10 text-center lg:text-left">
        <div className="flex lg:justify-start gap-2 mb-6 items-center justify-center">
          <Image
            src="/nnh-logo.png"
            alt="NNH AI Studio"
            width={32}
            height={32}
            className="w-8 h-8"
          />
          <span className="text-white font-semibold tracking-tight text-lg">
            NNH AI Studio
          </span>
        </div>
      </div>

      {isVerifying ? (
        <VerifyingToken t={t} />
      ) : verificationError !== null ? (
        <VerificationErrorState error={verificationError} t={t} />
      ) : passwordReset ? (
        <PasswordResetSuccess t={t} />
      ) : (
        <ResetPasswordFormContent
          register={register}
          handleSubmit={handleSubmit}
          onSubmit={onSubmit}
          errors={errors}
          actionError={actionError}
          fieldErrors={fieldErrors}
          isPending={isPending}
          password={password}
          t={t}
        />
      )}

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-[10px] text-zinc-600">
          © 2025 NNH AI Studio. {t("secured_by_supabase")}
        </p>
      </div>
    </>
  );
}

function ResetPasswordFormContent({
  register,
  handleSubmit,
  onSubmit,
  errors,
  actionError,
  fieldErrors,
  isPending,
  password,
  t,
}: {
  register: ReturnType<typeof useForm<ResetPasswordFormData>>["register"];
  handleSubmit: ReturnType<
    typeof useForm<ResetPasswordFormData>
  >["handleSubmit"];
  onSubmit: (data: ResetPasswordFormData) => Promise<void>;
  errors: ReturnType<
    typeof useForm<ResetPasswordFormData>
  >["formState"]["errors"];
  actionError: string | null | undefined;
  fieldErrors: Record<string, string[]> | undefined;
  isPending: boolean;
  password: string;
  t: TranslateFn;
}): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <div className="space-y-1 text-center lg:text-left">
        <h1 className="text-2xl tracking-tight text-white font-semibold">
          {t("set_new_password")}
        </h1>
        <p className="text-sm text-zinc-500">{t("create_strong_password")}</p>
      </div>

      {/* Error Message */}
      {actionError !== null &&
        actionError !== undefined &&
        actionError !== "" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {actionError}
          </motion.div>
        )}

      {/* Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit(onSubmit)(e);
        }}
        className="space-y-4"
      >
        <div className="space-y-1">
          <Label
            htmlFor="password"
            className="text-xs font-medium text-zinc-400"
          >
            {t("new_password")}
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("password")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 pr-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
            <button
              type="button"
              onClick={() => {
                setShowPassword(!showPassword);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {/* Server-side validation errors */}
          <FieldErrors serverErrors={fieldErrors?.password} />
          {/* Password Strength Indicator with real-time requirements */}
          <PasswordStrength password={password} t={t} />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="confirmPassword"
            className="text-xs font-medium text-zinc-400"
          >
            {t("confirm_password")}
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("confirmPassword")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 pr-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.confirmPassword !== undefined && (
            <p className="text-xs text-red-400">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <LoadingButton isLoading={isPending} loadingText={t("updating")}>
          <>
            {t("update_password")}
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>
    </motion.div>
  );
}

function VerifyingToken({ t }: { t: TranslateFn }): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-white">
        {t("verifying_link") || "Verifying your reset link..."}
      </h2>
      <p className="text-sm text-zinc-400">
        {t("please_wait") || "Please wait a moment"}
      </p>
    </motion.div>
  );
}

function VerificationErrorState({
  error,
  t,
}: {
  error: string;
  t: TranslateFn;
}): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
        <Lock className="h-8 w-8 text-red-500" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-white">
        {t("reset_failed") || "Reset Link Invalid"}
      </h2>
      <p className="mb-6 text-sm text-zinc-400">{error}</p>
      <Link
        href="/forgot-password"
        className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        {t("request_new_link") || "Request a new reset link"}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </motion.div>
  );
}

function PasswordResetSuccess({ t }: { t: TranslateFn }): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
        <Check className="h-8 w-8 text-green-500" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-white">
        {t("password_updated")}
      </h2>
      <p className="mb-6 text-sm text-zinc-400">
        {t("password_reset_success")}
      </p>
      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        {t("sign_in_now")}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </motion.div>
  );
}
