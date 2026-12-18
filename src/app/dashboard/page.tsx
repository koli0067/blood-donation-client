"use client";

import {
  CheckCircle2,
  Droplets,
  Eye,
  HeartHandshake,
  LayoutDashboard,
  Pencil,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type UserRole = "admin" | "volunteer" | "donor";
type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

type SessionUser = {
  name?: string;
  email?: string;
  role?: UserRole;
};

type OverviewStats = {
  totalUsers: number;
  totalRequests: number;
  totalFunds: number;
};

type DonationItem = {
  _id: string;
  recipientName: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  status: DonationStatus;
  donorInfo?: {
    name?: string;
    email?: string;
  } | null;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const DONATIONS_API = `${API_BASE}/api/admin/donations`;

const STATUS_BADGE: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

export default function DashboardOverviewPage() {
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState<UserRole>("donor");
  const [authReady, setAuthReady] = useState(false);

  // Admin & Volunteer state
  const [stats, setStats] = useState<OverviewStats>({
    totalUsers: 0,
    totalRequests: 0,
    totalFunds: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Donor state
  const [recentRequests, setRecentRequests] = useState<DonationItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<DonationItem | null>(null);

  useEffect(() => {
    const applyUser = (u: SessionUser | null | undefined) => {
      if (!u) return;
      if (u.name) setUserName(u.name.trim());
      if (u.email) setUserEmail(u.email.trim().toLowerCase());
      if (u.role === "admin" || u.role === "volunteer" || u.role === "donor") {
        setUserRole(u.role);
      }
    };

    const raw =
      typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (raw) {
      try {
        applyUser(JSON.parse(raw) as SessionUser);
        setAuthReady(true);
        return;
      } catch {
        // ignore invalid json
      }
    }

    fetch(`${API_BASE}/api/auth/me`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: SessionUser; data?: SessionUser } | null) => {
        applyUser(data?.user ?? data?.data);
      })
      .catch(() => {
        // ignore if endpoint isn't present
      })
      .finally(() => {
        setAuthReady(true);
      });
  }, []);

  const isAdminOrVolunteer = userRole === "admin" || userRole === "volunteer";

  const fetchStats = useCallback(async () => {
    if (!authReady || !isAdminOrVolunteer) return;
    setStatsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/stats`, {
        credentials: "include",
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: OverviewStats;
        message?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Failed to load overview stats");
      }
      setStats({
        totalUsers: json.data.totalUsers ?? 0,
        totalRequests: json.data.totalRequests ?? 0,
        totalFunds: json.data.totalFunds ?? 0,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load overview data",
      );
    } finally {
      setStatsLoading(false);
    }
  }, [authReady, isAdminOrVolunteer]);

  const fetchRecentRequests = useCallback(async () => {
    if (!authReady || isAdminOrVolunteer) return;
    if (!userEmail) {
      setRecentRequests([]);
      setRequestsLoading(false);
      return;
    }

    setRequestsLoading(true);
    try {
      const params = new URLSearchParams({
        email: userEmail,
        page: "1",
        limit: "3",
      });
      const res = await fetch(`${DONATIONS_API}/my?${params.toString()}`, {
        credentials: "include",
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: DonationItem[];
        message?: string;
      };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load recent requests");
      }
      setRecentRequests((json.data ?? []).slice(0, 3));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load requests",
      );
    } finally {
      setRequestsLoading(false);
    }
  }, [authReady, isAdminOrVolunteer, userEmail]);

  useEffect(() => {
    if (isAdminOrVolunteer) {
      fetchStats();
    } else {
      fetchRecentRequests();
    }
  }, [fetchRecentRequests, fetchStats, isAdminOrVolunteer]);

  const handleStatusChange = async (
    id: string,
    nextStatus: "done" | "canceled",
  ) => {
    try {
      const res = await fetch(`${DONATIONS_API}/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update status");
      }
      toast.success(`Request marked as ${nextStatus}`);
      fetchRecentRequests();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update status",
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${DONATIONS_API}/${deleteTarget._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to delete request");
      }
      toast.success("Donation request deleted");
      setDeleteTarget(null);
      fetchRecentRequests();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete request",
      );
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200/90 bg-white p-8 text-center text-sm text-slate-500">
        Loading dashboard...
      </div>
    );
  }

  // ==============================
  // 1 & 2. ADMIN & VOLUNTEER VIEW
  // ==============================
  if (isAdminOrVolunteer) {
    const cards = [
      {
        title: "Total Users",
        value: statsLoading ? "..." : stats.totalUsers.toLocaleString(),
        subtitle: "Registered platform members",
        icon: Users,
        badgeClass: "bg-rose-50 text-primary",
        href: userRole === "admin" ? "/dashboard/all-users" : "/dashboard",
      },
      {
        title: "Blood Donation Requests",
        value: statsLoading ? "..." : stats.totalRequests.toLocaleString(),
        subtitle: "Total blood requests created",
        icon: Droplets,
        badgeClass: "bg-red-50 text-red-600",
        href: "/dashboard/all-blood-donation-request",
      },
      {
        title: "Total Funding",
        value: statsLoading ? "..." : `$${stats.totalFunds.toLocaleString()}`,
        subtitle: "Collected fund contributions",
        icon: HeartHandshake,
        badgeClass: "bg-emerald-50 text-emerald-700",
        href: "/dashboard",
      },
    ];

    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
              <LayoutDashboard className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-slate-950">
                Welcome back, {userName}
              </h1>
              <p className="text-sm text-slate-600">
                Quick summary of users, blood donation requests, and funds.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {userRole === "admin" && (
              <Button
                variant="outline"
                size="sm"
                render={<Link href="/dashboard/all-users" />}
              >
                All Users
              </Button>
            )}
            <Button
              size="sm"
              render={<Link href="/dashboard/all-blood-donation-request" />}
            >
              All Donation Requests
            </Button>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                href={card.href}
                className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      {card.title}
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-950">
                      {card.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {card.subtitle}
                    </p>
                  </div>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.badgeClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  // ==============================
  // 3. DONOR VIEW
  // ==============================
  const showRequestsSection = !requestsLoading && recentRequests.length > 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <LayoutDashboard className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              Welcome back, {userName}
            </h1>
            <p className="text-sm text-slate-600">
              Manage your blood donation requests and track donor responses.
            </p>
          </div>
        </div>

        <Button
          size="sm"
          render={<Link href="/dashboard/create-donation-request" />}
        >
          <Droplets className="mr-1.5 h-4 w-4" />
          Create Donation Request
        </Button>
      </div>

      {showRequestsSection && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Donation Requests
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b bg-slate-50/80 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Recipient Name</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Time</th>
                    <th className="px-4 py-3 font-medium">Blood Group</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Donor Info</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.map((item) => {
                    const location = [
                      item.recipientDistrict,
                      item.recipientUpazila,
                    ]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <tr
                        key={item._id}
                        className="border-b last:border-0 hover:bg-slate-50/50"
                      >
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {item.recipientName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {location || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.donationDate || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.donationTime || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                            {item.bloodGroup || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                              STATUS_BADGE[item.status]
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.status === "inprogress" && item.donorInfo
                            ? `${item.donorInfo.name || "Donor"} (${item.donorInfo.email || ""})`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {item.status === "inprogress" && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs text-emerald-700"
                                  onClick={() =>
                                    handleStatusChange(item._id, "done")
                                  }
                                >
                                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                  Done
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs text-rose-700"
                                  onClick={() =>
                                    handleStatusChange(item._id, "canceled")
                                  }
                                >
                                  <XCircle className="mr-1 h-3.5 w-3.5" />
                                  Cancel
                                </Button>
                              </>
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              render={
                                <Link
                                  href={`/dashboard/edit-donation-request/${item._id}`}
                                  title="Edit"
                                />
                              }
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-destructive"
                              onClick={() => setDeleteTarget(item)}
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              render={
                                <Link
                                  href={`/donation-requests/${item._id}`}
                                  title="View Details"
                                />
                              }
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-start">
            <Button
              variant="outline"
              render={<Link href="/dashboard/my-donation-requests" />}
            >
              View My All Request
            </Button>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-bold text-slate-950">
              Confirm Delete
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete the donation request for{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget.recipientName}
              </span>
              ?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={confirmDelete}
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}