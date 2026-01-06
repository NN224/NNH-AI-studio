"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Eye, EyeOff, Check, ArrowRight } from "lucide-react";
import Link from "next/link";
import { updatePasswordAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import { LoadingButton, PasswordStrength } from "./auth-components";

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm() {
  const [passwordReset, setPasswordReset] = useState(false);
  const router = useRouter();

  const { execute, isPending, error: actionError } = useServerAction(updatePasswordAction, {
    onSuccess: () => {
      setPasswordReset(true);
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const password = watch("password", "");

  const onSubmit = async (data: ResetPasswordFormData) => {
    await execute({ password: data.password });
  };

  return (
    <>
      {/* Header */}
      <div className="mb-10 text-center lg:text-left">
        <div className="flex lg:justify-start gap-2 mb-6 items-center justify-center">
          <Image src="/nnh-logo.png" alt="NNH AI Studio" width={32} height={32} className="w-8 h-8" />
          <span className="text-white font-semibold tracking-tight text-lg">
            NNH AI Studio
          </span>
        </div>
      </div>

      {passwordReset ? (
        <PasswordResetSuccess />
      ) : (
        <ResetPasswordFormContent
          register={register}
          handleSubmit={handleSubmit}
          onSubmit={onSubmit}
          errors={errors}
          actionError={actionError}
          isPending={isPending}
          password={password}
        />
      )}

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-[10px] text-zinc-600">
          © 2025 NNH AI Studio. Secured by Supabase.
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
  isPending,
  password,
}: {
  register: ReturnType<typeof useForm<ResetPasswordFormData>>["register"];
  handleSubmit: ReturnType<typeof useForm<ResetPasswordFormData>>["handleSubmit"];
  onSubmit: (data: ResetPasswordFormData) => Promise<void>;
  errors: ReturnType<typeof useForm<ResetPasswordFormData>>["formState"]["errors"];
  actionError: string | null | undefined;
  isPending: boolean;
  password: string;
}) {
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
          Set new password
        </h1>
        <p className="text-sm text-zinc-500">
          Create a strong password for your account
        </p>
      </div>

      {/* Error Message */}
      {actionError && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {actionError}
        </motion.div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="password" className="text-xs font-medium text-zinc-400">
            New Password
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
          {/* Password Strength Indicator */}
          <PasswordStrength password={password} />
        </div>

        <div className="space-y-1">
          <Label htmlFor="confirmPassword" className="text-xs font-medium text-zinc-400">
            Confirm Password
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
          {errors.confirmPassword && (
            <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>
          )}
        </div>

        <LoadingButton isLoading={isPending} loadingText="Updating...">
          <>
            Update Password
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>
    </motion.div>
  );
}

function PasswordResetSuccess() {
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
      <h2 className="mb-2 text-xl font-bold text-white">Password updated!</h2>
      <p className="mb-6 text-sm text-zinc-400">
        Your password has been reset successfully.
        Redirecting you to sign in...
      </p>
      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        Sign In Now
        <ArrowRight className="h-4 w-4" />
      </Link>
    </motion.div>
  );
}
