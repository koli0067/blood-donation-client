"use client";

import {
  CheckCircle2,
  Droplets,
  Eye,
  LayoutDashboard,
  Pencil,
  Trash2,
  XCircle,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import DeleteConfirmModal from "./DeleteConfirmModal";
import type { DonationItem, DonationStatus } from "./overview-types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const DONATIONS_API = `${API_BASE}/api/admin/donations`;
const TOKEN_STORAGE_KEY = "bloodlink_jwt_token";

const STATUS_BADGE: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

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

export default function DonorOverview() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: authPending } = authClient.useSession();
  const userName = session?.user.name?.trim() || "User";
  const userEmail = session?.user.email?.trim().toLowerCase() ?? "";

  const [recentRequests, setRecentRequests] = useState<DonationItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<DonationItem | null>(null);

  const fetchRecentRequests = useCallback(async () => {
    if (authPending || !session) return;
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
        cache: "no-store",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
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
      setRecentRequests((json.data ?? []).slice(0, 3));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load requests",
      );
    } finally {
      setRequestsLoading(false);
    }
  }, [authPending, router, session, userEmail]);

  useEffect(() => {
    if (!authPending && !session) {
      router.replace("/login");
      return;
    }

    fetchRecentRequests();
  }, [authPending, fetchRecentRequests, router, session]);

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
      await fetchRecentRequests();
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
      await fetchRecentRequests();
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

  const showRequestsSection = !requestsLoading && recentRequests.length > 0;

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
      </motion.div>

      {showRequestsSection && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: reduceMotion ? 0 : 0.28 }}
          className="space-y-4"
        >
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
        </motion.div>
      )}

      <DeleteConfirmModal
        request={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}