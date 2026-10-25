"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence } from "framer-motion";
import { createBrowserClient } from "@supabase/ssr";
import { TabSwitcher, SuccessOverlay } from "./auth-components";
import { useTranslations } from "next-intl";
import { DASHBOARD_PATH, buildPostLoginPath } from "@/lib/auth/redirect-utils";
import { SignInForm } from "./login-form/sign-in-form";
import { SignUpForm } from "./login-form/sign-up-form";
import { SignUpSuccess } from "./login-form/sign-up-success";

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
        <p className="text-2xs text-muted-foreground">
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
