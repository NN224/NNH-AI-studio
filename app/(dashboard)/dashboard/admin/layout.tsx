import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isOwnerEmail } from "@/lib/config/owner";
import {
  LayoutDashboard,
  Users,
  DollarSign,
  CreditCard,
  Bot,
  Settings,
} from "lucide-react";
import Link from "next/link";

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/sign-in");
  }

  // Get user email
  const userEmail = user.email ?? null;

  // Check if owner
  if (!hasValue(userEmail) || !isOwnerEmail(userEmail)) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-muted/40">
        <div className="p-6">
          <h2 className="text-lg font-semibold">Admin Panel</h2>
          <p className="text-sm text-muted-foreground">Mission Control</p>
        </div>
        <nav className="space-y-1 px-3">
          <NavLink href="/dashboard/admin" icon={LayoutDashboard}>
            Dashboard
          </NavLink>
          <NavLink href="/dashboard/admin/users" icon={Users}>
            Users
          </NavLink>
          <NavLink href="/dashboard/admin/revenue" icon={DollarSign}>
            Revenue
          </NavLink>
          <NavLink href="/dashboard/admin/subscriptions" icon={CreditCard}>
            Subscriptions
          </NavLink>
          <NavLink href="/dashboard/admin/ai" icon={Bot}>
            AI Usage
          </NavLink>
          <NavLink href="/dashboard/admin/settings" icon={Settings}>
            Settings
          </NavLink>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

function NavLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof LayoutDashboard;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent"
    >
      <Icon className="h-4 w-4" />
      {children}
    </Link>
  );
}
