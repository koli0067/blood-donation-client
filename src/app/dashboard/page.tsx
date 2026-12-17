"use client";

import {
  Droplets,
  HeartHandshake,
  LayoutDashboard,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type OverviewStats = {
  totalUsers: number;
  totalRequests: number;
  totalFunds: number;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function DashboardOverviewPage() {
  const [stats, setStats] = useState<OverviewStats>({
    totalUsers: 0,
    totalRequests: 0,
    totalFunds: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const cards = [
    {
      title: "Total Users",
      value: loading ? "..." : stats.totalUsers.toLocaleString(),
      subtitle: "Registered platform members",
      icon: Users,
      badgeClass: "bg-rose-50 text-primary",
      href: "/dashboard/all-users",
    },
    {
      title: "Blood Donation Requests",
      value: loading ? "..." : stats.totalRequests.toLocaleString(),
      subtitle: "Total blood requests created",
      icon: Droplets,
      badgeClass: "bg-red-50 text-red-600",
      href: "/dashboard/all-blood-donation-request",
    },
    {
      title: "Total Funding",
      value: loading ? "..." : `$${stats.totalFunds.toLocaleString()}`,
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
              Dashboard Overview
            </h1>
            <p className="text-sm text-slate-600">
              Quick summary of users, blood donation requests, and funds.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<Link href="/dashboard/all-users" />}>
            All Users
          </Button>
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