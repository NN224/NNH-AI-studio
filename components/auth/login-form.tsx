"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Chrome,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  User,
  Check,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { loginAction, signupAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import {
  TabSwitcher,
  PasswordStrength,
  SuccessOverlay,
  LoadingButton,
  FieldErrors,
  type TranslateFn,
} from "./auth-components";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";
import { DASHBOARD_PATH, buildPostLoginPath } from "@/lib/auth/redirect-utils";

function createLoginSchema(
  t: TranslateFn,
): z.ZodObject<{ email: z.ZodString; password: z.ZodString }> {
  return z.object({
    email: z.string().email(t("validation_email_invalid")),
    password: z.string().min(6, t("validation_password_min_6")),
  });
}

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

type LoginFormData = z.infer<ReturnType<typeof createLoginSchema>>;
type SignupFormData = z.infer<ReturnType<typeof createSignupSchema>>;
type RouterInstance = ReturnType<typeof useRouter>;

export function LoginForm({
  defaultTab = "signin",
}: {
  defaultTab?: "signin" | "signup";
}): React.JSX.Element {
  const t = useTranslations("auth");
  const [activeTab, setActiveTab] = useState<"signin" | "signup">(defaultTab);
  const [showSuccess, setShowSuccess] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const postLoginPath = buildPostLoginPath(
    searchParams.get("redirect"),
    searchParams.get("plan"),
  );

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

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

      {/* Tab Switcher */}
      <TabSwitcher activeTab={activeTab} setActiveTab={setActiveTab} t={t} />

      {/* Forms with Animation */}
      <AnimatePresence mode="wait">
        {activeTab === "signin" ? (
          <SignInForm
            key="signin"
            setShowSuccess={setShowSuccess}
            router={router}
            supabase={supabase}
            postLoginPath={postLoginPath}
            onSwitchToSignup={() => setActiveTab("signup")}
            t={t}
          />
        ) : signupSuccess ? (
          <SignUpSuccess key="signup-success" t={t} />
        ) : (
          <SignUpForm
            key="signup"
            setSignupSuccess={setSignupSuccess}
            supabase={supabase}
            postLoginPath={postLoginPath}
            onSwitchToSignin={() => setActiveTab("signin")}
            t={t}
          />
        )}
      </AnimatePresence>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-[10px] text-zinc-600">
          © 2025 NNH AI Studio. {t("secured_by_supabase")}
        </p>
      </div>

      {/* Success Overlay for Sign In */}
      <SuccessOverlay
        show={showSuccess}
        title={t("welcome_back")}
        message={
          postLoginPath === DASHBOARD_PATH
            ? t("redirecting_to_dashboard")
            : t("redirecting_after_login")
        }
      />
    </>
  );
}

// Sign In Form Component
function SignInForm({
  setShowSuccess,
  router,
  supabase,
  postLoginPath,
  onSwitchToSignup,
  t,
}: {
  setShowSuccess: (show: boolean) => void;
  router: RouterInstance;
  supabase: SupabaseClient;
  postLoginPath: string;
  onSwitchToSignup: () => void;
  t: TranslateFn;
}): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Use Safe Action hook
  const {
    execute,
    isPending,
    error: actionError,
  } = useServerAction(loginAction, {
    onSuccess: () => {
      setShowSuccess(true);
      setTimeout(() => {
        router.push(postLoginPath);
      }, 2000);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const loginSchema = createLoginSchema(t);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  const onSubmit = async (data: LoginFormData): Promise<void> => {
    await execute(data);
  };

  const handleGoogleLogin = async (): Promise<void> => {
    setIsGoogleLoading(true);
    try {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/supabase?next=${encodeURIComponent(postLoginPath)}`,
        },
      });
    } catch (error) {
      logError("Google login error:", error);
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
      <div className="space-y-1 text-center lg:text-left">
        <h1 className="text-2xl tracking-tight text-white font-semibold">
          {t("welcome_back_title")}
        </h1>
        <p className="text-sm text-zinc-500">{t("enter_credentials")}</p>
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

      {/* Google Sign In */}
      <button
        onClick={() => void handleGoogleLogin()}
        disabled={isGoogleLoading || isPending}
        className="w-full flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed border border-zinc-800 text-white text-sm font-medium h-10 rounded-md transition-colors"
      >
        {isGoogleLoading ? (
          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        ) : (
          <Chrome className="h-4 w-4" />
        )}
        {t("continue_with_google")}
      </button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-zinc-800" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-black px-2 text-zinc-600">
            {t("or_continue_with")}
          </span>
        </div>
      </div>

      {/* Sign In Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit(onSubmit)(e);
        }}
        className="space-y-4"
      >
        <div className="space-y-1">
          <Label htmlFor="email" className="text-xs font-medium text-zinc-400">
            {t("email")}
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="email"
              type="email"
              placeholder={t("placeholder_email")}
              {...register("email")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.email && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="password"
              className="text-xs font-medium text-zinc-400"
            >
              {t("password")}
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs text-primary hover:text-primary/80 transition-colors"
            >
              {t("forgot_password")}
            </Link>
          </div>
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
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-red-400">{errors.password.message}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="remember"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-700 bg-zinc-900 text-primary focus:ring-primary focus:ring-offset-0"
          />
          <label
            htmlFor="remember"
            className="text-xs text-zinc-500 select-none cursor-pointer"
          >
            {t("remember_me")}
          </label>
        </div>

        <LoadingButton isLoading={isPending} loadingText={t("signing_in")}>
          <>
            {t("sign_in")}
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>

      {/* Sign Up Link */}
      <p className="text-center text-sm text-zinc-400">
        {t("dont_have_account")}{" "}
        <button
          onClick={onSwitchToSignup}
          className="font-medium text-primary hover:text-primary/80 transition-colors"
        >
          {t("sign_up")}
        </button>
      </p>
    </motion.div>
  );
}

// Sign Up Form Component
function SignUpForm({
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
      <div className="space-y-1 text-center lg:text-left">
        <h1 className="text-2xl tracking-tight text-white font-semibold">
          {t("create_account_title")}
        </h1>
        <p className="text-sm text-zinc-500">{t("start_optimizing")}</p>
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

      {/* Google Sign Up */}
      <button
        onClick={() => void handleGoogleSignup()}
        disabled={isGoogleLoading || isPending}
        className="w-full flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed border border-zinc-800 text-white text-sm font-medium h-10 rounded-md transition-colors"
      >
        {isGoogleLoading ? (
          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        ) : (
          <Chrome className="h-4 w-4" />
        )}
        {t("sign_up_with_google")}
      </button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-zinc-800" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-black px-2 text-zinc-600">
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
          <Label
            htmlFor="fullName"
            className="text-xs font-medium text-zinc-400"
          >
            {t("full_name")}
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="fullName"
              type="text"
              placeholder={t("placeholder_full_name")}
              {...register("fullName")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.fullName !== undefined && (
            <p className="text-xs text-red-400">{errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="signup-email"
            className="text-xs font-medium text-zinc-400"
          >
            {t("work_email")}
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="signup-email"
              type="email"
              placeholder={t("placeholder_work_email")}
              {...register("email")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.email !== undefined && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="signup-password"
            className="text-xs font-medium text-zinc-400"
          >
            {t("password")}
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("password")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 pr-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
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

        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="terms"
            checked={acceptTerms}
            onChange={(e) => {
              setAcceptTerms(e.target.checked);
            }}
            className="w-4 h-4 mt-0.5 rounded border-zinc-700 bg-zinc-900 text-primary focus:ring-primary focus:ring-offset-0"
          />
          <label
            htmlFor="terms"
            className="text-xs text-zinc-500 leading-tight"
          >
            {t("agree_to")}{" "}
            <Link
              href="/terms"
              className="text-zinc-300 hover:text-white underline decoration-zinc-600"
            >
              {t("terms_of_service")}
            </Link>{" "}
            {t("and")}{" "}
            <Link
              href="/privacy"
              className="text-zinc-300 hover:text-white underline decoration-zinc-600"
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
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>

      {/* Sign In Link */}
      <p className="text-center text-sm text-zinc-400">
        {t("already_have_account")}{" "}
        <button
          onClick={onSwitchToSignin}
          className="font-medium text-primary hover:text-primary/80 transition-colors"
        >
          {t("sign_in")}
        </button>
      </p>
    </motion.div>
  );
}

function SignUpSuccess({ t }: { t: TranslateFn }): React.JSX.Element {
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
        {t("check_your_email")}
      </h2>
      <p className="mb-6 text-sm text-zinc-400">{t("confirmation_sent")}</p>
      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        <ArrowRight className="h-4 w-4 rotate-180" />
        {t("back_to_sign_in")}
      </Link>
    </motion.div>
  );
}
