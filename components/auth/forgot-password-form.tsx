"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Image from "next/image";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Mail, ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import { LoadingButton, type TranslateFn } from "./auth-components";
import { useTranslations } from "next-intl";

function createForgotPasswordSchema(
  t: TranslateFn,
): z.ZodObject<{ email: z.ZodString }> {
  return z.object({
    email: z.string().email(t("validation_email_invalid")),
  });
}

type ForgotPasswordFormData = z.infer<
  ReturnType<typeof createForgotPasswordSchema>
>;

export function ForgotPasswordForm(): React.JSX.Element {
  const t = useTranslations("auth");
  const [emailSent, setEmailSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const {
    execute,
    isPending,
    error: actionError,
  } = useServerAction(forgotPasswordAction, {
    onSuccess: () => {
      setEmailSent(true);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const forgotPasswordSchema = createForgotPasswordSchema(t);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onBlur",
  });

  const onSubmit = async (data: ForgotPasswordFormData): Promise<void> => {
    setSubmittedEmail(data.email);
    await execute(data);
  };

  return (
    <>
      {/* Header */}
      <div className="mb-10 text-center lg:text-start">
        <div className="flex lg:justify-start gap-2 mb-6 items-center justify-center">
          <Image
            src="/nnh-logo.png"
            alt="NNH AI Studio"
            width={32}
            height={32}
            className="w-8 h-8"
          />
          <span className="text-ui-12 font-semibold tracking-tight text-lg">
            NNH AI Studio
          </span>
        </div>
      </div>

      {emailSent ? (
        <EmailSentSuccess email={submittedEmail} t={t} />
      ) : (
        <ForgotPasswordFormContent
          register={register}
          handleSubmit={handleSubmit}
          onSubmit={onSubmit}
          errors={errors}
          actionError={actionError}
          isPending={isPending}
          t={t}
        />
      )}

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-2xs text-muted-foreground">
          © 2025 NNH AI Studio. {t("secured_by_supabase")}
        </p>
      </div>
    </>
  );
}

function ForgotPasswordFormContent({
  register,
  handleSubmit,
  onSubmit,
  errors,
  actionError,
  isPending,
  t,
}: {
  register: ReturnType<typeof useForm<ForgotPasswordFormData>>["register"];
  handleSubmit: ReturnType<
    typeof useForm<ForgotPasswordFormData>
  >["handleSubmit"];
  onSubmit: (data: ForgotPasswordFormData) => Promise<void>;
  errors: ReturnType<
    typeof useForm<ForgotPasswordFormData>
  >["formState"]["errors"];
  actionError: string | null | undefined;
  isPending: boolean;
  t: TranslateFn;
}): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <div className="space-y-1 text-center lg:text-start">
        <h1 className="text-2xl tracking-tight text-ui-12 font-semibold">
          {t("reset_password_title")}
        </h1>
        <p className="text-sm text-ui-6">{t("reset_password_desc")}</p>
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

      {/* Form */}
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

        <LoadingButton isLoading={isPending} loadingText={t("sending")}>
          {t("send_reset_link")}
        </LoadingButton>
      </form>

      {/* Back to Sign In */}
      <Button
        asChild
        variant="ghost"
        size="auto"
        className="text-muted-foreground hover:text-foreground"
      >
        <Link href="/login" className="flex items-center justify-center gap-2">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("back_to_sign_in")}
        </Link>
      </Button>
    </motion.div>
  );
}

function EmailSentSuccess({
  email,
  t,
}: {
  email: string;
  t: TranslateFn;
}): React.JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="text-center py-8"
    >
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-success-bg/10">
        <Check className="h-8 w-8 text-success" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-ui-12">
        {t("check_your_email")}
      </h2>
      <p className="mb-2 text-sm text-ui-7">
        {t("reset_link_sent", { email })}
      </p>
      <p className="mb-6 text-xs text-ui-6">{t("check_spam")}</p>
      <Button asChild variant="ghost" size="auto">
        <Link href="/login">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("back_to_sign_in")}
        </Link>
      </Button>
    </motion.div>
  );
}
