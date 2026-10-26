import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getTranslations } from "next-intl/server";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("reset_password_title"),
    description: t("reset_password_description"),
  };
}

export default function ResetPasswordPage(): ReactElement {
  return (
    <AuthFrame>
      <ResetPasswordForm />
    </AuthFrame>
  );
}
