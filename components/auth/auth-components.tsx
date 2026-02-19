"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Translation function type used across auth components
 * Compatible with next-intl's useTranslations hook
 */
export type TranslateFn = (
  key: string,
  values?: Record<string, string | number>,
) => string;

interface TabSwitcherProps {
  activeTab: "signin" | "signup";
  setActiveTab: (tab: "signin" | "signup") => void;
  t: TranslateFn;
}

export function TabSwitcher({
  activeTab,
  setActiveTab,
  t,
}: TabSwitcherProps): React.JSX.Element {
  return (
    <div className="flex p-1 mb-8 bg-zinc-900/50 border border-zinc-800 rounded-lg w-full">
      <button
        onClick={() => setActiveTab("signin")}
        className={cn(
          "flex-1 transition-all duration-200 text-xs font-medium rounded-md py-1.5",
          activeTab === "signin"
            ? "bg-zinc-800 text-white shadow-sm"
            : "text-zinc-500 hover:text-zinc-300",
        )}
      >
        {t("tab_sign_in")}
      </button>
      <button
        onClick={() => setActiveTab("signup")}
        className={cn(
          "flex-1 transition-all duration-200 text-xs font-medium rounded-md py-1.5",
          activeTab === "signup"
            ? "bg-zinc-800 text-white shadow-sm"
            : "text-zinc-500 hover:text-zinc-300",
        )}
      >
        {t("tab_sign_up")}
      </button>
    </div>
  );
}

interface PasswordStrengthProps {
  password: string;
  t: TranslateFn;
}

/**
 * Password requirements with real-time validation feedback
 * Shows each requirement with check/x icons as user types
 */
export function PasswordStrength({
  password,
  t,
}: PasswordStrengthProps): React.JSX.Element {
  const requirements = [
    {
      key: "length",
      label: t("password_req_length"),
      met: password.length >= 8,
    },
    {
      key: "uppercase",
      label: t("password_req_uppercase"),
      met: /[A-Z]/.test(password),
    },
    {
      key: "number",
      label: t("password_req_number"),
      met: /[0-9]/.test(password),
    },
  ];

  const metCount = requirements.filter((r) => r.met).length;
  const allMet = metCount === requirements.length;

  // Calculate strength for the bar (include special chars as bonus)
  const hasSpecialChar = /[^A-Za-z0-9]/.test(password);
  const strength = metCount + (hasSpecialChar && allMet ? 1 : 0);

  const colors = ["bg-red-500", "bg-yellow-500", "bg-yellow-500", "bg-primary"];
  const labels = [
    t("password_weak"),
    t("password_fair"),
    t("password_good"),
    t("password_strong"),
  ];

  return (
    <div className="pt-2 space-y-2">
      {/* Requirements checklist */}
      <div className="space-y-1">
        {requirements.map((req) => (
          <div
            key={req.key}
            className={cn(
              "flex items-center gap-2 text-[11px] transition-colors duration-200",
              password.length === 0
                ? "text-zinc-500"
                : req.met
                  ? "text-green-500"
                  : "text-red-400",
            )}
          >
            <div
              className={cn(
                "w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all duration-200",
                password.length === 0
                  ? "bg-zinc-800"
                  : req.met
                    ? "bg-green-500/20"
                    : "bg-red-500/20",
              )}
            >
              {password.length > 0 &&
                (req.met ? (
                  <Check className="w-2.5 h-2.5" />
                ) : (
                  <span className="text-[8px] font-bold">!</span>
                ))}
            </div>
            <span>{req.label}</span>
          </div>
        ))}
      </div>

      {/* Strength bar */}
      <div className="flex gap-1 h-1">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={cn(
              "flex-1 rounded-full transition-all duration-300",
              index < strength
                ? colors[Math.max(0, strength - 1)]
                : "bg-zinc-800",
            )}
          />
        ))}
      </div>

      {/* Strength label */}
      {password && (
        <p
          className={cn(
            "text-[10px] text-right transition-colors",
            strength === 4
              ? "text-primary"
              : strength === 3
                ? "text-green-500"
                : strength === 2
                  ? "text-yellow-500"
                  : strength === 1
                    ? "text-red-500"
                    : "text-zinc-500",
          )}
        >
          {strength > 0 ? labels[strength - 1] : ""}
        </p>
      )}
    </div>
  );
}

interface SuccessOverlayProps {
  show: boolean;
  title?: string;
  message?: string;
}

export function SuccessOverlay({
  show,
  title = "Welcome Aboard!",
  message = "Redirecting you to the dashboard...",
}: SuccessOverlayProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", duration: 0.3 }}
            className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-2xl flex flex-col items-center max-w-sm text-center"
          >
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
            <p className="text-sm text-zinc-400 mb-6">{message}</p>

            {/* Animated Progress Bar */}
            <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden">
              <motion.div
                className="bg-primary h-full"
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 2, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Display multiple field errors (for server-side validation)
 * Shows all errors in a stacked list with animation
 */
interface FieldErrorsProps {
  /** Single error message from react-hook-form */
  clientError?: string;
  /** Array of errors from server action fieldErrors */
  serverErrors?: string[];
}

export function FieldErrors({
  clientError,
  serverErrors,
}: FieldErrorsProps): React.JSX.Element | null {
  // Combine client and server errors, prioritize client error
  const errors: string[] = [];
  if (clientError !== undefined && clientError !== null && clientError !== "") {
    errors.push(clientError);
  }
  if (serverErrors !== undefined && serverErrors !== null) {
    serverErrors.forEach((err) => {
      if (!errors.includes(err)) errors.push(err);
    });
  }

  if (errors.length === 0) return null;

  return (
    <div className="space-y-0.5">
      {errors.map((error, index) => (
        <motion.p
          key={`${error}-${index}`}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          className="text-xs text-red-400 flex items-start gap-1.5"
        >
          <span className="shrink-0 mt-0.5 w-1 h-1 rounded-full bg-red-400" />
          <span>{error}</span>
        </motion.p>
      ))}
    </div>
  );
}

interface LoadingButtonProps {
  isLoading: boolean;
  children: React.ReactNode;
  loadingText?: string;
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}

export function LoadingButton({
  isLoading,
  children,
  loadingText = "Loading...",
  className,
  type = "submit",
  onClick,
  disabled,
}: LoadingButtonProps): React.JSX.Element {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled === true || isLoading}
      className={cn(
        "group w-full bg-primary hover:bg-primary/90 text-white text-sm font-medium h-10 rounded-md transition-all flex items-center justify-center gap-2",
        "shadow-[0_0_15px_rgba(255,107,0,0.3)] hover:shadow-[0_0_20px_rgba(255,107,0,0.5)]",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className,
      )}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{loadingText}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
