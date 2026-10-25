"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Chrome, Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { loginAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import { LoadingButton, type TranslateFn } from "../auth-components";
import { logError } from "@/lib/logger";

function createLoginSchema(
  t: TranslateFn,
): z.ZodObject<{ email: z.ZodString; password: z.ZodString }> {
  return z.object({
    email: z.string().email(t("validation_email_invalid")),
    password: z.string().min(6, t("validation_password_min_6")),
  });
}

type LoginFormData = z.infer<ReturnType<typeof createLoginSchema>>;
type RouterInstance = ReturnType<typeof useRouter>;

// Sign In Form Component
export function SignInForm({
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
      <div className="space-y-1 text-center lg:text-start">
        <h1 className="text-2xl tracking-tight text-ui-12 font-semibold">
          {t("welcome_back_title")}
        </h1>
        <p className="text-sm text-ui-6">{t("enter_credentials")}</p>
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

      {/* Google Sign In */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => void handleGoogleLogin()}
        disabled={isGoogleLoading || isPending}
        className="w-full"
      >
        {isGoogleLoading ? (
          <div className="w-4 h-4 border-2 border-ui-12/20 border-t-ui-12 rounded-full animate-spin" />
        ) : (
          <Chrome className="h-4 w-4" />
        )}
        {t("continue_with_google")}
      </Button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-ui-3" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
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
          <Label htmlFor="email" className="text-xs font-medium text-ui-7">
            {t("email")}
          </Label>
          <div className="relative">
            <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-6" />
            <Input
              id="email"
              type="email"
              placeholder={t("placeholder_email")}
              {...register("email")}
              className="h-10 bg-ui-2/50 border-ui-3 ps-10 text-ui-12 placeholder:text-ui-6 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.email && (
            <p className="text-xs text-danger">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-medium text-ui-7">
              {t("password")}
            </Label>
            <Button asChild variant="ghost" size="auto" className="text-xs">
              <Link href="/forgot-password">{t("forgot_password")}</Link>
            </Button>
          </div>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-6" />
            <Input
              id="password"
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
          {errors.password && (
            <p className="text-xs text-danger">{errors.password.message}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="remember"
            checked={rememberMe}
            onCheckedChange={(checked) => {
              setRememberMe(checked === true);
            }}
          />
          <label
            htmlFor="remember"
            className="text-xs text-ui-6 select-none cursor-pointer"
          >
            {t("remember_me")}
          </label>
        </div>

        <LoadingButton isLoading={isPending} loadingText={t("signing_in")}>
          <>
            {t("sign_in")}
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>

      {/* Sign Up Link */}
      <p className="text-center text-sm text-ui-7">
        {t("dont_have_account")}{" "}
        <Button variant="ghost" size="auto" onClick={onSwitchToSignup}>
          {t("sign_up")}
        </Button>
      </p>
    </motion.div>
  );
}
