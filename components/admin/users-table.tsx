"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Eye, Ban, Trash2, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { PaginationControls } from "./pagination-controls";
import { SuspendUserDialog } from "./suspend-user-dialog";
import { DeleteUserDialog } from "./delete-user-dialog";
import { ReactivateUserDialog } from "./reactivate-user-dialog";
import { BulkActionToolbar } from "./bulk-action-toolbar";

type User = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  subscriptionTier: "free" | "starter" | "pro" | "agency";
  onboardingCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  accountsCount: number;
  locationsCount: number;
  isSuspended: boolean | null;
  isDeleted: boolean | null;
};

interface UsersTableProps {
  users: User[];
  total: number;
  page: number;
  limit: number;
}

export function UsersTable({
  users,
  total,
  page,
  limit,
}: UsersTableProps): React.JSX.Element {
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reactivateDialogOpen, setReactivateDialogOpen] = useState(false);

  const handleSelectAll = (checked: boolean): void => {
    if (checked) {
      setSelectedUserIds(users.map((u) => u.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleSelectUser = (userId: string, checked: boolean): void => {
    if (checked) {
      setSelectedUserIds((prev) => [...prev, userId]);
    } else {
      setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
    }
  };

  const isAllSelected =
    users.length > 0 && selectedUserIds.length === users.length;
  const isSomeSelected =
    selectedUserIds.length > 0 && selectedUserIds.length < users.length;

  const getUserStatus = (user: User): "active" | "suspended" | "deleted" => {
    if (user.isDeleted === true) return "deleted";
    if (user.isSuspended === true) return "suspended";
    return "active";
  };

  const getStatusBadge = (
    status: "active" | "suspended" | "deleted",
  ): React.JSX.Element => {
    const variants = {
      active: {
        variant: "default" as const,
        label: "Active",
        icon: CheckCircle,
      },
      suspended: {
        variant: "secondary" as const,
        label: "Suspended",
        icon: Ban,
      },
      deleted: {
        variant: "destructive" as const,
        label: "Deleted",
        icon: Trash2,
      },
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <BulkActionToolbar
        selectedUserIds={selectedUserIds}
        onClearSelection={() => setSelectedUserIds([])}
        onComplete={() => router.refresh()}
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  className={
                    isSomeSelected ? "data-[state=checked]:bg-primary/50" : ""
                  }
                />
              </TableHead>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Accounts</TableHead>
              <TableHead className="text-center">Locations</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground"
                >
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const status = getUserStatus(user);
                const isSelected = selectedUserIds.includes(user.id);
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          handleSelectUser(user.id, checked === true)
                        }
                        aria-label={`Select ${user.email}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {user.fullName ?? "—"}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{getStatusBadge(status)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{user.accountsCount}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{user.locationsCount}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDistanceToNow(new Date(user.createdAt), {
                        addSuffix: true,
                      })}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() =>
                              router.push(`/dashboard/admin/users/${user.id}`)
                            }
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          {status === "active" && (
                            <DropdownMenuItem
                              className="text-yellow-600"
                              onClick={() => {
                                setSelectedUser(user);
                                setSuspendDialogOpen(true);
                              }}
                            >
                              <Ban className="mr-2 h-4 w-4" />
                              Suspend User
                            </DropdownMenuItem>
                          )}
                          {status === "suspended" && (
                            <DropdownMenuItem
                              className="text-green-600"
                              onClick={() => {
                                setSelectedUser(user);
                                setReactivateDialogOpen(true);
                              }}
                            >
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Reactivate User
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          {status !== "deleted" && (
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => {
                                setSelectedUser(user);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete User
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <PaginationControls
          currentPage={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
        />
      )}

      {/* Dialogs */}
      {selectedUser !== null && (
        <>
          <SuspendUserDialog
            user={selectedUser}
            open={suspendDialogOpen}
            onOpenChange={setSuspendDialogOpen}
          />
          <DeleteUserDialog
            user={selectedUser}
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
          />
          <ReactivateUserDialog
            user={selectedUser}
            open={reactivateDialogOpen}
            onOpenChange={setReactivateDialogOpen}
          />
        </>
      )}
    </div>
  );
}
