"use client";

import {
  Droplets,
  HeartHandshake,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  type FundingResponse,
  formatFundingCurrency,
  getFundingSummary,
} from "@/lib/funding-summary";
import { getJwtToken } from "@/lib/jwt";
import DeleteConfirmModal from "./DeleteConfirmModal";
import RecentRequestsTable from "./RecentRequestsTable";
import type {
  DonationItem,
  DonationStatus,
  OverviewStats,
  UserRole,
} from "./overview-types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const DONATIONS_API = `${API_BASE}/api/admin/donations`;

function getAuthHeaders(extra?: HeadersInit): HeadersInit {
  const token = getJwtToken();
  return {
    ...(extra ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

type AdminVolunteerOverviewProps = {
  userRole: Exclude<UserRole, "donor">;
};

export default function AdminVolunteerOverview({
  userRole,
}: AdminVolunteerOverviewProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: authPending } = authClient.useSession();
  const userName = session?.user.name?.trim() || "User";
  const userEmail = session?.user.email?.trim().toLowerCase() ?? "";
  const userId = String(session?.user.id ?? "");

  const [stats, setStats] = useState<OverviewStats>({
    totalUsers: 0,
    totalRequests: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [fundingTotal, setFundingTotal] = useState(0);
  const [fundingCurrency, setFundingCurrency] = useState("USD");
  const [fundingLoading, setFundingLoading] = useState(true);
  const [fundingError, setFundingError] = useState(false);
  const [recentDonations, setRecentDonations] = useState<DonationItem[]>([]);
  const [donationsLoading, setDonationsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<DonationItem | null>(null);

  const fetchStats = useCallback(async () => {
    if (authPending || !session) return;
    setStatsLoading(true);
    try {
     const res = await fetch(`${API_BASE}/api/admin/stats`, {
        credentials: "include",
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as {
        success?: boolean;
        data?: OverviewStats & { totalFunds?: number };
        message?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Failed to load overview stats");
      }
      setStats({
        totalUsers: json.data.totalUsers ?? 0,
        totalRequests: json.data.totalRequests ?? 0,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load overview data",
      );
    } finally {
      setStatsLoading(false);
    }
  }, [authPending,router, session]);

  const fetchFundingTotal = useCallback(async () => {
    setFundingLoading(true);
    setFundingError(false);
    try {
      const res = await fetch(`${API_BASE}/api/funding`, {
        credentials: "include",
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      const json = (await res.json()) as FundingResponse;
      if (!res.ok || json.success === false) {
        throw new Error(json.message || "Failed to load total funding");
      }

      const summary = getFundingSummary(json);
      setFundingTotal(summary.totalAmount);
      setFundingCurrency(summary.currency);
    } catch (error) {
      setFundingError(true);
      toast.error(
        error instanceof Error ? error.message : "Could not load total funding",
      );
    } finally {
      setFundingLoading(false);
    }
  }, []);

  const fetchRecentDonations = useCallback(async () => {
    if (authPending || !session) return;
    setDonationsLoading(true);
    try {
      const params = new URLSearchParams({ page: "1", limit: "5" });
      const res = await fetch(`${DONATIONS_API}?${params.toString()}`, {
        credentials: "include",
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as {
        success?: boolean;
        data?: DonationItem[];
        message?: string;
      };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load recent requests");
      }
      setRecentDonations((json.data ?? []).slice(0, 5));
    } catch {
      setRecentDonations([]);
    } finally {
      setDonationsLoading(false);
    }
  }, [authPending,router, session]);

  useEffect(() => {
    if (!authPending && !session) {
      router.replace("/login");
      return;
    }

    if (!authPending && session) {
      fetchFundingTotal();
      fetchStats();
      fetchRecentDonations();
    }
  }, [
    authPending,
    fetchFundingTotal,
    fetchRecentDonations,
    fetchStats,
    router,
    session,
  ]);

  const handleStatusChange = async (
    id: string,
    nextStatus: DonationStatus,
  ) => {
    try {
      const res = await fetch(`${DONATIONS_API}/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as {
        success?: boolean;
        message?: string;
      };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update status");
      }
      toast.success(`Request marked as ${nextStatus}`);
      await fetchRecentDonations();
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
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as {
        success?: boolean;
        message?: string;
      };
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to delete request");
      }
      toast.success("Donation request deleted");
      setDeleteTarget(null);
      await Promise.all([fetchRecentDonations(), fetchStats()]);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete request",
      );
    }
  };

  if (authPending || !session) {
    return (
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200/90 bg-white p-8 text-center text-sm text-slate-500">
        Loading dashboard...
      </div>
    );
  }

  const cards = [
    {
      title: "Total Donor",
      value: statsLoading ? "..." : stats.totalUsers.toLocaleString(),
      subtitle: "Registered platform members",
      icon: Users,
      badgeClass: "bg-rose-50 text-primary",
    },
    {
      title: "Blood Donation Requests",
      value: statsLoading ? "..." : stats.totalRequests.toLocaleString(),
      subtitle: "Total blood requests created",
      icon: Droplets,
      badgeClass: "bg-red-50 text-red-600",
    },
    {
      title: "Total Funding",
      value: fundingLoading
        ? "..."
        : fundingError
          ? "—"
          : formatFundingCurrency(fundingTotal, fundingCurrency),
      subtitle: "Collected fund contributions",
      icon: HeartHandshake,
      badgeClass: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: reduceMotion ? 0 : 0.28 }}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <LayoutDashboard className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              Welcome, {userName}
            </h1>
            <p className="text-sm text-slate-600">
              Quick summary of users, blood donation requests, and funds.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            render={<Link href="/dashboard/all-blood-donation-request" />}
          >
            All Donation Requests
          </Button>
        </div>
      </motion.div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                delay: reduceMotion ? 0 : index * 0.06,
              }}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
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
            </motion.div>
          );
        })}
      </div>

      <RecentRequestsTable
        role={userRole}
        requests={recentDonations}
        loading={donationsLoading}
        userEmail={userEmail}
        userId={userId}
        onStatusChange={handleStatusChange}
        onDelete={setDeleteTarget}
      />

      <DeleteConfirmModal
        request={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}