"use client";

// This component now redirects to LoginForm with signup tab active
// The actual signup form is integrated into LoginForm for better UX

import React from "react";
import { LoginForm } from "./login-form";

export function SignupForm(): React.JSX.Element {
  // The LoginForm component now handles both signin and signup
  // with a tab switcher for better user experience
  // We pass defaultTab="signup" to start with the signup form
  return <LoginForm defaultTab="signup" />;
}
