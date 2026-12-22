"use client";

import {
  CheckCircle2,
  Droplets,
  Eye,
  MoreVertical,
  Pencil,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

type DonationItem = {
  _id: string;
  recipientName: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  status: DonationStatus;
  requesterEmail?: string;
  donorInfo?: {
    name?: string;
    email?: string;
  } | null;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// তোমার ব্যাকএন্ডে donations.routes যে প্রিফিক্সে মাউন্ট করা, সেটা ঠিক রাখো (যেমন /api/admin/donations বা /api/donations)
const DONATIONS_API = `${API_BASE}/api/admin/donations`;
const ITEMS_PER_PAGE = 5;

const STATUS_BADGE: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

export default function MyDonationRequestsPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const currentUser = session?.user;
  const userEmail = currentUser?.email?.trim().toLowerCase() ?? "";
  const isVolunteer = currentUser?.role === "volunteer";
  const [requests, setRequests] = useState<DonationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>(
    "all",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<DonationItem | null>(null);

  useEffect(() => {
    if (!sessionPending && !currentUser) {
      router.replace("/login");
    }
  }, [currentUser, router, sessionPending]);

  const fetchMyRequests = useCallback(async () => {
    if (sessionPending) return;
    if (!currentUser || !userEmail) {
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        email: userEmail,
        page: String(currentPage),
        limit: String(ITEMS_PER_PAGE),
      });

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
     const token = localStorage.getItem('bloodlink_jwt_token')
      const res = await fetch(`${DONATIONS_API}/my?${params.toString()}`, {
        credentials: "include",
        cache: "no-store",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type':'application/json'

        }
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = (await res.json()) as {
        success?: boolean;
        data?: DonationItem[];
        pagination?: { total?: number; totalPages?: number };
        message?: string;
      };

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load your requests");
      }

      const list = json.data ?? [];
      const pages = Math.max(1, json.pagination?.totalPages ?? 1);
      setRequests(list);
      setTotalItems(json.pagination?.total ?? list.length);
      setTotalPages(pages);

      if (currentPage > pages) {
        setCurrentPage(pages);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load requests",
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, currentUser, router, sessionPending, statusFilter, userEmail]);

  useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);





const handleStatusChange = async (
    id: string,
    nextStatus: DonationStatus,
  ) => {
    try {
      const token = localStorage.getItem("bloodlink_jwt_token");
      const res = await fetch(`${DONATIONS_API}/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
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
      fetchMyRequests();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update status",
      );
    }
  };



const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const token = localStorage.getItem("bloodlink_jwt_token");
      const res = await fetch(`${DONATIONS_API}/${deleteTarget._id}`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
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
      fetchMyRequests();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete request",
      );
    }
  };

  if (sessionPending || !currentUser) {
    return (
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Redirecting to login...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              My Donation Requests
            </h1>
            <p className="text-sm text-slate-600">
              All blood donation requests created by you.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "pending", "inprogress", "done", "canceled"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === st
                    ? "bg-primary text-primary-foreground"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {st}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Recipient</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Blood Group</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Donor Info</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    Loading your donation requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No donation requests found.
                  </td>
                </tr>
              ) : (
                requests.map((item) => {
                  const location = [
                    item.recipientDistrict,
                    item.recipientUpazila,
                  ]
                    .filter(Boolean)
                    .join(", ");
                  const isRequestOwner =
                    Boolean(userEmail) &&
                    item.requesterEmail?.trim().toLowerCase() === userEmail;
                  const canManageRequest = !isVolunteer || isRequestOwner;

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
                        {[item.donationDate, item.donationTime]
                          .filter(Boolean)
                          .join(" · ") || "—"}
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
                          {!isVolunteer && item.status === "inprogress" && (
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

                          {isVolunteer && (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Update status for ${item.recipientName}`}
                                  />
                                }
                              >
                                <MoreVertical className="h-4 w-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                {(
                                  [
                                    "pending",
                                    "inprogress",
                                    "done",
                                    "canceled",
                                  ] as const
                                ).map((status) => (
                                  <DropdownMenuItem
                                    key={status}
                                    disabled={status === item.status}
                                    onClick={() =>
                                      handleStatusChange(item._id, status)
                                    }
                                    className="cursor-pointer capitalize"
                                  >
                                    {status === "inprogress"
                                      ? "In Progress"
                                      : status}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}

                          {canManageRequest && (
                            <>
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
                            </>
                          )}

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
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm">
          <p className="text-slate-500">
            Page {currentPage} of {totalPages} ({totalItems} requests)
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

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-bold text-slate-950">Confirm Delete</h2>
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