"use client";

import {
  ArrowRight,
  CheckCircle2,
  Eye,
  MoreVertical,
  Pencil,
  Trash2,
  XCircle,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DonationItem, DonationStatus, UserRole } from "./overview-types";

const STATUS_BADGE: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

type RecentRequestsTableProps = {
  role: Exclude<UserRole, "donor">;
  requests: DonationItem[];
  loading: boolean;
  userEmail: string;
  userId: string;
  onStatusChange: (id: string, status: DonationStatus) => void;
  onDelete: (request: DonationItem) => void;
};

export default function RecentRequestsTable({
  role,
  requests,
  loading,
  userEmail,
  userId,
  onStatusChange,
  onDelete,
}: RecentRequestsTableProps) {
  const reduceMotion = useReducedMotion();
  const isAdmin = role === "admin";

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: reduceMotion ? 0 : 0.28 }}
      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Recent requests
          </h2>
          <p className="text-xs text-slate-500">
            Latest blood donation requests across the platform
          </p>
        </div>
        <Link
          href="/dashboard/all-blood-donation-request"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="p-6 text-sm text-slate-500">
          Loading recent requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="p-6 text-sm text-slate-500">
          No recent donation requests to display.
        </div>
      ) : (
        <div className="w-full">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-xs text-slate-600">
              <tr>
                <th className="w-[14%] px-3 py-3 font-medium">Recipient</th>
                <th className="w-[16%] px-3 py-3 font-medium">Location</th>
                <th className="w-[10%] px-3 py-3 font-medium">Blood Group</th>
                <th className="w-[14%] px-3 py-3 font-medium">Date &amp; Time</th>
                <th className="w-[14%] px-3 py-3 font-medium">Donor Info</th>
                <th className="w-[10%] px-3 py-3 font-medium">Status</th>
                <th className="w-[22%] px-3 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.map((item) => {
                const location = [
                  item.recipientDistrict,
                  item.recipientUpazila,
                ]
                  .filter(Boolean)
                  .join(", ");
                const donorText =
                  item.donorInfo?.name || item.donorInfo?.email || "—";
                const ownerEmails = [
                  item.requesterEmail,
                  item.createdByEmail,
                  item.userEmail,
                ]
                  .map((email) => email?.trim().toLowerCase())
                  .filter(Boolean);
                const ownerIds = [
                  item.requesterId,
                  item.createdById,
                  item.userId,
                ].filter(Boolean);
                const ownsRequest =
                  (Boolean(userEmail) && ownerEmails.includes(userEmail)) ||
                  (Boolean(userId) && ownerIds.includes(userId));
                const canManageRequest = isAdmin || ownsRequest;

                return (
                  <tr
                    key={item._id}
                    className="border-b last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="break-words px-3 py-3 font-medium text-slate-900">
                      {item.recipientName}
                    </td>
                    <td className="break-words px-3 py-3 text-slate-600">
                      {location || item.hospitalName || "—"}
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
                        {isAdmin && item.status === "inprogress" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 shrink-0 px-2 text-xs text-emerald-700"
                              onClick={() => onStatusChange(item._id, "done")}
                            >
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                              Done
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 shrink-0 px-2 text-xs text-rose-700"
                              onClick={() => onStatusChange(item._id, "canceled")}
                            >
                              <XCircle className="mr-1 h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </>
                        )}

                        {!isAdmin && (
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
                                    onStatusChange(item._id, status)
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
                          <Link
                            href={`/dashboard/edit-donation-request/${item._id}`}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                        )}

                        {canManageRequest && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-destructive"
                            onClick={() => onDelete(item)}
                            title="Delete Request"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="sr-only">Delete Request</span>
                          </Button>
                        )}

                        <Link
                          href={`/donation-requests/${item._id}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-primary"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
