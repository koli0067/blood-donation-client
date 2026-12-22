"use client";

import {
  MoreVertical,
  Shield,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

type UserRole = "donor" | "volunteer" | "admin";
type UserStatus = "active" | "blocked";

type UserRow = {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  status: UserStatus;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  const TOKEN_STORAGE_KEY = "bloodlink_jwt_token";

function getAuthHeaders(extra?: HeadersInit): HeadersInit {
  const token =
    typeof window !== "undefined"
      ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
      : null;

  return {
    ...(extra ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const ITEMS_PER_PAGE = 5;

export default function AllUsersPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const currentUser = session?.user;
  const isAdmin = currentUser?.role === "admin";

  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  useEffect(() => {
    if (sessionPending) return;

    if (!currentUser) {
      router.replace("/login");
      return;
    }

    if (!isAdmin) {
      router.replace("/dashboard");
    }
  }, [currentUser, isAdmin, router, sessionPending]);

  const fetchUsers = useCallback(async () => {
    if (sessionPending || !currentUser || !isAdmin) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(ITEMS_PER_PAGE),
      });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

     const res = await fetch(
        `${API_BASE}/api/admin/users?${params.toString()}`,
        {
          credentials: "include",
          cache: "no-store",
          headers: getAuthHeaders(),
        },
      );

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        router.replace("/dashboard");
        return;
      }

      const json = (await res.json()) as {
        success?: boolean;
        data?: UserRow[];
        pagination?: { total?: number; totalPages?: number };
        message?: string;
      };

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load users");
      }

      const nextUsers = json.data ?? [];
      const nextTotalPages = Math.max(1, json.pagination?.totalPages ?? 1);

      setUsers(nextUsers);
      setTotalUsers(json.pagination?.total ?? nextUsers.length);
      setTotalPages(nextTotalPages);

      if (currentPage > nextTotalPages) {
        setCurrentPage(nextTotalPages);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load users",
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, currentUser, isAdmin, router, sessionPending, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleStatusChange = async (userId: string, nextStatus: UserStatus) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${userId}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        router.replace("/dashboard");
        return;
      }

      const json = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update status");
      }

      toast.success(
        nextStatus === "blocked" ? "User blocked successfully" : "User unblocked",
      );
      fetchUsers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update status",
      );
    }
  };

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${userId}/role`, {
        method: "PATCH",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ role: nextRole }),
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        router.replace("/dashboard");
        return;
      }

      const json = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update role");
      }

      toast.success(`User role updated to ${nextRole}`);
      fetchUsers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update role",
      );
    }
  };

  if (sessionPending || !currentUser || !isAdmin) {
    return (
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Redirecting...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">All Users</h1>
            <p className="text-sm text-slate-600">
              Manage user roles and account status across the platform.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(["all", "active", "blocked"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setCurrentPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === status
                  ? "bg-primary text-primary-foreground"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Avatar</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No users found for this filter.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr
                    key={user._id}
                    className="border-b last:border-0 hover:bg-slate-50/50"
                  >
                    <td className="px-4 py-3">
                      <Avatar className="h-9 w-9 border">
                        <AvatarImage
                          src={user.image ?? undefined}
                          alt={user.name}
                        />
                        <AvatarFallback className="bg-rose-50 text-xs font-semibold text-primary">
                          {(user.name || user.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {user.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          user.status === "blocked"
                            ? "bg-red-100 text-red-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Actions for ${user.name}`}
                            />
                          }
                        >
                          <MoreVertical className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {user.status === "active" ? (
                            <DropdownMenuItem
                              onClick={() =>
                                handleStatusChange(user._id, "blocked")
                              }
                              className="cursor-pointer text-destructive focus:text-destructive"
                            >
                              <UserX className="mr-2 h-4 w-4" />
                              Block User
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() =>
                                handleStatusChange(user._id, "active")
                              }
                              className="cursor-pointer text-emerald-700 focus:text-emerald-700"
                            >
                              <UserCheck className="mr-2 h-4 w-4" />
                              Unblock User
                            </DropdownMenuItem>
                          )}

                          <DropdownMenuSeparator />

                          {user.role === "donor" && (
                            <DropdownMenuItem
                              onClick={() =>
                                handleRoleChange(user._id, "volunteer")
                              }
                              className="cursor-pointer"
                            >
                              <Shield className="mr-2 h-4 w-4" />
                              Make Volunteer
                            </DropdownMenuItem>
                          )}

                          {user.role !== "admin" && (
                            <DropdownMenuItem
                              onClick={() =>
                                handleRoleChange(user._id, "admin")
                              }
                              className="cursor-pointer"
                            >
                              <ShieldCheck className="mr-2 h-4 w-4" />
                              Make Admin
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm">
          <p className="text-slate-500">
            Page {currentPage} of {totalPages} ({totalUsers} users)
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || loading}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages || loading}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}