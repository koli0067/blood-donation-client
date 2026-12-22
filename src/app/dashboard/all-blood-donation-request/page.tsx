"use client";

import {
  CheckCircle2,
  Clock,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

type DonationRequestRow = {
  _id: string;
  recipientName: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  hospitalName?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  status: DonationStatus;
  requesterName?: string;
  requesterEmail?: string;
  donorInfo?: {
    name?: string;
    email?: string;
  } | null;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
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

const STATUS_BADGE: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

export default function AllBloodDonationRequestPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const isVolunteer = user?.role === "volunteer";
  const userEmail = user?.email?.trim().toLowerCase() ?? "";

  const [requests, setRequests] = useState<DonationRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>(
    "all",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    if (!sessionPending && !user) {
      router.replace("/login");
    }
  }, [router, sessionPending, user]);

  const fetchRequests = useCallback(async () => {
    if (sessionPending || !user) return;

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
        `${API_BASE}/api/admin/donations?${params.toString()}`,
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

      const json = (await res.json()) as {
        success?: boolean;
        data?: DonationRequestRow[];
        pagination?: { total?: number; totalPages?: number };
        message?: string;
      };

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load donation requests");
      }

      const nextList = json.data ?? [];
      const nextTotalPages = Math.max(1, json.pagination?.totalPages ?? 1);

      setRequests(nextList);
      setTotalItems(json.pagination?.total ?? nextList.length);
      setTotalPages(nextTotalPages);

      if (currentPage > nextTotalPages) {
        setCurrentPage(nextTotalPages);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not load donation requests",
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, router, sessionPending, statusFilter, user]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleStatusUpdate = async (id: string, nextStatus: DonationStatus) => {
    try {
     const res = await fetch(`${API_BASE}/api/admin/donations/${id}/status`, {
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

      toast.success(`Status updated to ${nextStatus}`);
      fetchRequests();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update status",
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
     const res = await fetch(`${API_BASE}/api/admin/donations/${id}`, {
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
      fetchRequests();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete request",
      );
    }
  };

  if (sessionPending || !user) {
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
              All Blood Donation Requests
            </h1>
            <p className="text-sm text-slate-600">
              View, filter, update status, and manage blood donation requests.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "pending", "inprogress", "done", "canceled"] as const).map(
            (status) => (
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
            ),
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="w-full">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-slate-600">
              <tr>
                <th className="w-[14%] px-3 py-3 font-medium">Recipient</th>
                <th className="w-[16%] px-3 py-3 font-medium">Location</th>
                <th className="w-[10%] px-3 py-3 font-medium">Blood Group</th>
                <th className="w-[14%] px-3 py-3 font-medium">Date & Time</th>
                <th className="w-[14%] px-3 py-3 font-medium">Donor Info</th>
                <th className="w-[10%] px-3 py-3 font-medium">Status</th>
                <th className="w-[22%] px-3 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    Loading donation requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No blood donation requests found.
                  </td>
                </tr>
              ) : (
                requests.map((item) => {
                  const locationText = [
                    item.recipientUpazila,
                    item.recipientDistrict,
                  ]
                    .filter(Boolean)
                    .join(", ");

                  const donorText =
                    item.donorInfo?.name || item.donorInfo?.email || "—";
                  const isVolunteerOwner =
                    isVolunteer &&
                    Boolean(userEmail) &&
                    item.requesterEmail?.trim().toLowerCase() === userEmail;
                  const canManageRequest = isAdmin || isVolunteerOwner;

                  return (
                    <tr
                      key={item._id}
                      className="border-b last:border-0 hover:bg-slate-50/50"
                    >
                      <td className="break-words px-3 py-3 font-medium text-slate-900">
                        {item.recipientName}
                      </td>
                      <td className="break-words px-3 py-3 text-slate-600">
                        {locationText || item.hospitalName || "—"}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                          {item.bloodGroup || "—"}
                        </span>
                      </td>
                      <td className="break-words px-3 py-3 text-slate-600">
                        {[item.donationDate, item.donationTime]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </td>
                      <td className="break-words px-3 py-3 text-slate-600">
                        {item.status === "inprogress" ? donorText : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            STATUS_BADGE[item.status]
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {!isVolunteer && item.status === "inprogress" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs text-emerald-700"
                                onClick={() =>
                                  handleStatusUpdate(item._id, "done")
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
                                  handleStatusUpdate(item._id, "canceled")
                                }
                              >
                                <XCircle className="mr-1 h-3.5 w-3.5" />
                                Cancel
                              </Button>
                            </>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2"
                            render={
                              <Link
                                href={`/donation-requests/${item._id}`}
                                title="View request"
                              />
                            }
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span className="sr-only">View</span>
                          </Button>
                          {canManageRequest && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              render={
                                <Link
                                  href={`/dashboard/edit-donation-request/${item._id}`}
                                  title="Edit request"
                                />
                              }
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span className="sr-only">Edit</span>
                            </Button>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Actions for ${item.recipientName}`}
                                />
                              }
                            >
                              <MoreVertical className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              {isVolunteer ? (
                                (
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
                                      handleStatusUpdate(item._id, status)
                                    }
                                    className="cursor-pointer capitalize"
                                  >
                                    {status === "inprogress"
                                      ? "In Progress"
                                      : status}
                                  </DropdownMenuItem>
                                ))
                              ) : (
                                <>
                                  {item.status !== "done" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleStatusUpdate(item._id, "done")
                                      }
                                      className="cursor-pointer text-emerald-700 focus:text-emerald-700"
                                    >
                                      <CheckCircle2 className="mr-2 h-4 w-4" />
                                      Mark as Done
                                    </DropdownMenuItem>
                                  )}
                                  {item.status !== "canceled" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleStatusUpdate(item._id, "canceled")
                                      }
                                      className="cursor-pointer text-amber-700 focus:text-amber-700"
                                    >
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Cancel Request
                                    </DropdownMenuItem>
                                  )}
                                  {item.status !== "inprogress" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleStatusUpdate(
                                          item._id,
                                          "inprogress",
                                        )
                                      }
                                      className="cursor-pointer"
                                    >
                                      <Clock className="mr-2 h-4 w-4" />
                                      Mark In Progress
                                    </DropdownMenuItem>
                                  )}
                                </>
                              )}
                              {canManageRequest && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => handleDelete(item._id)}
                                    className="cursor-pointer text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Request
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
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
    </div>
  );
}