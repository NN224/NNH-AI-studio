"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Chrome,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  User,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { signupAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import {
  PasswordStrength,
  LoadingButton,
  FieldErrors,
  type TranslateFn,
} from "../auth-components";
import { logError } from "@/lib/logger";

function createSignupSchema(t: TranslateFn): z.ZodObject<{
  fullName: z.ZodString;
  email: z.ZodString;
  password: z.ZodString;
  confirmPassword: z.ZodString;
}> {
  return z
    .object({
      fullName: z.string().min(2, t("validation_name_min_2")),
      email: z.string().email(t("validation_email_invalid")),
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
type SignupFormData = z.infer<ReturnType<typeof createSignupSchema>>;

// Sign Up Form Component
export function SignUpForm({
  setSignupSuccess,
  supabase,
  postLoginPath,
  onSwitchToSignin,
  t,
}: {
  setSignupSuccess: (success: boolean) => void;
  supabase: SupabaseClient;
  postLoginPath: string;
  onSwitchToSignin: () => void;
  t: TranslateFn;
}): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Use Safe Action hook for signup
  const {
    execute,
    isPending,
    error: actionError,
    fieldErrors,
  } = useServerAction(signupAction, {
    onSuccess: () => {
      setSignupSuccess(true);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const signupSchema = createSignupSchema(t);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: "onBlur",
  });

  const password = watch("password", "");

  const onSubmit = async (data: SignupFormData): Promise<void> => {
    if (!acceptTerms) {
      return;
    }
    await execute({
      email: data.email,
      password: data.password,
      fullName: data.fullName,
    });
  };

  const handleGoogleSignup = async (): Promise<void> => {
    setIsGoogleLoading(true);
    try {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/supabase?next=${encodeURIComponent(postLoginPath)}`,
        },
      });
    } catch (error) {
      logError("Google signup error:", error);
      setIsGoogleLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <div className="space-y-1 text-center lg:text-start">
        <h1 className="text-2xl tracking-tight text-ui-12 font-semibold">
          {t("create_account_title")}
        </h1>
        <p className="text-sm text-ui-6">{t("start_optimizing")}</p>
      </div>

      {/* Error Message */}
      {actionError !== null &&
        actionError !== undefined &&
        actionError !== "" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-danger-border/20 bg-danger-bg/10 p-3 text-sm text-danger"
          >
            {actionError}
          </motion.div>
        )}

      {/* Google Sign Up */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => void handleGoogleSignup()}
        disabled={isGoogleLoading || isPending}
        className="w-full"
      >
        {isGoogleLoading ? (
          <div className="w-4 h-4 border-2 border-ui-12/20 border-t-ui-12 rounded-full animate-spin" />
        ) : (
          <Chrome className="h-4 w-4" />
        )}
        {t("sign_up_with_google")}
      </Button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-ui-3" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            {t("or_sign_up_with")}
          </span>
        </div>
      </div>

      {/* Sign Up Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit(onSubmit)(e);
        }}
        className="space-y-4"
      >
        <div className="space-y-1">
          <Label htmlFor="fullName" className="text-xs font-medium text-ui-7">
            {t("full_name")}
          </Label>
          <div className="relative">
            <User className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-6" />
            <Input
              id="fullName"
              type="text"
              placeholder={t("placeholder_full_name")}
              {...register("fullName")}
              className="h-10 bg-ui-2/50 border-ui-3 ps-10 text-ui-12 placeholder:text-ui-6 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.fullName !== undefined && (
            <p className="text-xs text-danger">{errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="signup-email"
            className="text-xs font-medium text-ui-7"
          >
            {t("work_email")}
          </Label>
          <div className="relative">
            <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-6" />
            <Input
              id="signup-email"
              type="email"
              placeholder={t("placeholder_work_email")}
              {...register("email")}
              className="h-10 bg-ui-2/50 border-ui-3 ps-10 text-ui-12 placeholder:text-ui-6 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.email !== undefined && (
            <p className="text-xs text-danger">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="signup-password"
            className="text-xs font-medium text-ui-7"
          >
            {t("password")}
          </Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-6" />
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("password")}
              className="h-10 bg-ui-2/50 border-ui-3 ps-10 pe-10 text-ui-12 placeholder:text-ui-6 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
            <Button
              type="button"
              variant="ghost"
              size="auto"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute end-3 top-1/2 -translate-y-1/2"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
          {/* Server-side validation errors */}
          <FieldErrors serverErrors={fieldErrors?.password} />
          {/* Password Strength Indicator with real-time requirements */}
          <PasswordStrength password={password} t={t} />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="confirmPassword"
            className="text-xs font-medium text-ui-7"
          >
            {t("confirm_password")}
          </Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-6" />
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("confirmPassword")}
              className="h-10 bg-ui-2/50 border-ui-3 ps-10 pe-10 text-ui-12 placeholder:text-ui-6 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
            <Button
              type="button"
              variant="ghost"
              size="auto"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute end-3 top-1/2 -translate-y-1/2"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
          {errors.confirmPassword !== undefined && (
            <p className="text-xs text-danger">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <div className="flex items-start gap-2">
          <Checkbox
            id="terms"
            checked={acceptTerms}
            onCheckedChange={(checked) => {
              setAcceptTerms(checked === true);
            }}
            className="mt-0.5"
          />
          <label htmlFor="terms" className="text-xs text-ui-6 leading-tight">
            {t("agree_to")}{" "}
            <Link
              href="/terms"
              className="text-ui-8 hover:text-ui-12 underline decoration-ui-5"
            >
              {t("terms_of_service")}
            </Link>{" "}
            {t("and")}{" "}
            <Link
              href="/privacy"
              className="text-ui-8 hover:text-ui-12 underline decoration-ui-5"
            >
              {t("privacy_policy")}
            </Link>
          </label>
        </div>

        <LoadingButton
          isLoading={isPending}
          loadingText={t("creating_account")}
          disabled={!acceptTerms}
        >
          <>
            {t("create_account")}
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>

      {/* Sign In Link */}
      <p className="text-center text-sm text-ui-7">
        {t("already_have_account")}{" "}
        <Button variant="ghost" size="auto" onClick={onSwitchToSignin}>
          {t("sign_in")}
        </Button>
      </p>
    </motion.div>
  );
}
