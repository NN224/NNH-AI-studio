"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Chrome, Mail, Lock, ArrowRight, Eye, EyeOff, User, Check } from "lucide-react";
import Link from "next/link";
import { loginAction, signupAction } from "@/app/actions/auth";
import { useServerAction } from "@/hooks/use-server-action";
import { TabSwitcher, PasswordStrength, SuccessOverlay, LoadingButton } from "./auth-components";
import { cn } from "@/lib/utils";

// Schemas
const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signupSchema = z
  .object({
    fullName: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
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

type LoginFormData = z.infer<typeof loginSchema>;
type SignupFormData = z.infer<typeof signupSchema>;
type RouterInstance = ReturnType<typeof useRouter>;

export function LoginForm({ defaultTab = "signin" }: { defaultTab?: "signin" | "signup" }) {
  const [activeTab, setActiveTab] = useState<"signin" | "signup">(defaultTab);
  const [showSuccess, setShowSuccess] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  return (
    <>
      {/* Header */}
      <div className="mb-10 text-center lg:text-left">
        <div className="flex lg:justify-start gap-2 mb-6 items-center justify-center">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-orange-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-orange-900/20">
            N
          </div>
          <span className="text-white font-semibold tracking-tight text-lg">
            NNH AI Studio
          </span>
        </div>
      </div>

      {/* Tab Switcher */}
      <TabSwitcher activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Forms with Animation */}
      <AnimatePresence mode="wait">
        {activeTab === "signin" ? (
          <SignInForm 
            key="signin" 
            setShowSuccess={setShowSuccess}
            router={router}
            supabase={supabase}
            onSwitchToSignup={() => setActiveTab("signup")}
          />
        ) : signupSuccess ? (
          <SignUpSuccess key="signup-success" />
        ) : (
          <SignUpForm 
            key="signup" 
            setSignupSuccess={setSignupSuccess}
            supabase={supabase}
            onSwitchToSignin={() => setActiveTab("signin")}
          />
        )}
      </AnimatePresence>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-[10px] text-zinc-600">
          © 2025 NNH AI Studio. Secured by Supabase.
        </p>
      </div>

      {/* Success Overlay for Sign In */}
      <SuccessOverlay 
        show={showSuccess} 
        title="Welcome Back!"
        message="Redirecting you to the dashboard..."
      />
    </>
  );
}

// Sign In Form Component
function SignInForm({ 
  setShowSuccess, 
  router,
  supabase,
  onSwitchToSignup,
}: { 
  setShowSuccess: (show: boolean) => void;
  router: RouterInstance;
  supabase: SupabaseClient;
  onSwitchToSignup: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Use Safe Action hook
  const { execute, isPending, error: actionError } = useServerAction(loginAction, {
    onSuccess: () => {
      setShowSuccess(true);
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    await execute(data);
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/supabase`,
        },
      });
    } catch (error) {
      console.error("Google login error:", error);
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
          Welcome back
        </h1>
        <p className="text-sm text-zinc-500">
          Enter your credentials to access your dashboard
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

      {/* Google Sign In */}
      <button
        onClick={handleGoogleLogin}
        disabled={isGoogleLoading || isPending}
        className="w-full flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed border border-zinc-800 text-white text-sm font-medium h-10 rounded-md transition-colors"
      >
        {isGoogleLoading ? (
          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        ) : (
          <Chrome className="h-4 w-4" />
        )}
        Continue with Google
      </button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-zinc-800" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-black px-2 text-zinc-600">Or continue with</span>
        </div>
      </div>

      {/* Sign In Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="email" className="text-xs font-medium text-zinc-400">
            Email
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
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
            <Label htmlFor="password" className="text-xs font-medium text-zinc-400">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs text-primary hover:text-primary/80 transition-colors"
            >
              Forgot password?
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
          <label htmlFor="remember" className="text-xs text-zinc-500 select-none cursor-pointer">
            Remember me for 30 days
          </label>
        </div>

        <LoadingButton isLoading={isPending} loadingText="Signing in...">
          <>
            Sign In
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>

      {/* Sign Up Link */}
      <p className="text-center text-sm text-zinc-400">
        Don't have an account?{" "}
        <button
          onClick={onSwitchToSignup}
          className="font-medium text-primary hover:text-primary/80 transition-colors"
        >
          Sign up
        </button>
      </p>
    </motion.div>
  );
}

// Sign Up Form Component
function SignUpForm({ 
  setSignupSuccess,
  supabase,
  onSwitchToSignin,
}: { 
  setSignupSuccess: (success: boolean) => void;
  supabase: SupabaseClient;
  onSwitchToSignin: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Use Safe Action hook for signup
  const { execute, isPending, error: actionError } = useServerAction(signupAction, {
    onSuccess: () => {
      setSignupSuccess(true);
    },
    showSuccessToast: false,
    showErrorToast: false,
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  const password = watch("password", "");

  const onSubmit = async (data: SignupFormData) => {
    if (!acceptTerms) {
      return;
    }
    await execute({
      email: data.email,
      password: data.password,
      fullName: data.fullName,
    });
  };

  const handleGoogleSignup = async () => {
    setIsGoogleLoading(true);
    try {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/supabase`,
        },
      });
    } catch (error) {
      console.error("Google signup error:", error);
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
          Create an account
        </h1>
        <p className="text-sm text-zinc-500">
          Start optimizing your local presence with AI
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

      {/* Google Sign Up */}
      <button
        onClick={handleGoogleSignup}
        disabled={isGoogleLoading || isPending}
        className="w-full flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed border border-zinc-800 text-white text-sm font-medium h-10 rounded-md transition-colors"
      >
        {isGoogleLoading ? (
          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        ) : (
          <Chrome className="h-4 w-4" />
        )}
        Sign up with Google
      </button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-zinc-800" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-black px-2 text-zinc-600">Or sign up with</span>
        </div>
      </div>

      {/* Sign Up Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="fullName" className="text-xs font-medium text-zinc-400">
            Full Name
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="fullName"
              type="text"
              placeholder="John Doe"
              {...register("fullName")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.fullName && (
            <p className="text-xs text-red-400">{errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="signup-email" className="text-xs font-medium text-zinc-400">
            Work Email
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="signup-email"
              type="email"
              placeholder="name@company.com"
              {...register("email")}
              className="h-10 bg-zinc-900/50 border-zinc-800 pl-10 text-white placeholder:text-zinc-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>
          {errors.email && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="signup-password" className="text-xs font-medium text-zinc-400">
            Password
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
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded border-zinc-700 bg-zinc-900 text-primary focus:ring-primary focus:ring-offset-0"
          />
          <label htmlFor="terms" className="text-xs text-zinc-500 leading-tight">
            I agree to the{" "}
            <Link href="/terms" className="text-zinc-300 hover:text-white underline decoration-zinc-600">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-zinc-300 hover:text-white underline decoration-zinc-600">
              Privacy Policy
            </Link>
          </label>
        </div>

        <LoadingButton 
          isLoading={isPending} 
          loadingText="Creating account..."
          disabled={!acceptTerms}
        >
          <>
            Create Account
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </>
        </LoadingButton>
      </form>

      {/* Sign In Link */}
      <p className="text-center text-sm text-zinc-400">
        Already have an account?{" "}
        <button
          onClick={onSwitchToSignin}
          className="font-medium text-primary hover:text-primary/80 transition-colors"
        >
          Sign in
        </button>
      </p>
    </motion.div>
  );
}

// Sign Up Success Component
function SignUpSuccess() {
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
      <h2 className="mb-2 text-xl font-bold text-white">Check your email</h2>
      <p className="mb-6 text-sm text-zinc-400">
        We've sent a confirmation link to your email address. 
        Please click the link to verify your account.
      </p>
      <Link 
        href="/login"
        className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        <ArrowRight className="h-4 w-4 rotate-180" />
        Back to Sign In
      </Link>
    </motion.div>
  );
}
