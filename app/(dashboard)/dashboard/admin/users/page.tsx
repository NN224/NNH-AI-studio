import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listUsers } from "@/app/actions/admin/users";
import { UsersTable } from "@/components/admin/users-table";
import { SearchInput } from "@/components/admin/search-input";
import { ExportDialog } from "@/components/admin/export-dialog";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface UsersPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

export default async function UsersPage({
  searchParams,
}: UsersPageProps): Promise<React.JSX.Element> {
  const resolvedParams = await searchParams;
  const pageParam = resolvedParams.page ?? "1";
  const parsedPage = Number.parseInt(pageParam, 10);
  const page = Number.isNaN(parsedPage) ? 1 : parsedPage;
  const search = resolvedParams.search ?? "";

  const result = await listUsers({ page, limit: 20, search });

  if (!result.success) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Users Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage all users in the system
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
          <p className="text-destructive">{result.error}</p>
        </div>
      </div>
    );
  }

  const { users, total } = result.data || { users: [], total: 0 };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Users Management
            </h1>
            <p className="text-muted-foreground mt-1">
              {total} total users • Page {page}
            </p>
          </div>
        </div>
        <ExportDialog />
      </div>

      {/* Search */}
      <Suspense fallback={<Skeleton className="h-10 w-full max-w-md" />}>
        <SearchInput placeholder="Search users by name or email..." />
      </Suspense>

      {/* Users Table */}
      <Suspense fallback={<Skeleton className="h-96" />}>
        <UsersTable users={users} total={total} page={page} limit={20} />
      </Suspense>
    </div>
  );
}
