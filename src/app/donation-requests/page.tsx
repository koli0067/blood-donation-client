"use client";

import { CalendarDays, Droplets, MapPin } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type DonationRequest = {
  _id: string;
  recipientName: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  hospitalName?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  requestMessage?: string;
  status: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PAGE_SIZE = 9;

export default function DonationRequestsPage() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const isAuthenticated = Boolean(session?.user);

  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchPendingRequests = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const params = new URLSearchParams({
          status: "pending",
          page: String(currentPage),
          limit: String(PAGE_SIZE),
        });
        const response = await fetch(
          `${API_BASE}/api/admin/donations?${params.toString()}`,
          { credentials: "include", cache: "no-store" },
        );
        const json = (await response.json()) as {
          success?: boolean;
          data?: DonationRequest[];
          pagination?: { totalPages?: number };
          message?: string;
        };

        if (response.status === 401) {
          if (active) {
            setRequests([]);
            setTotalPages(1);
            setLoadError("");
          }
          return;
        }

        if (!response.ok || !json.success) {
          throw new Error(json.message || "Could not load donation requests.");
        }

        if (active) {
          setRequests(
            (json.data ?? []).filter((item) => item.status === "pending"),
          );
          setTotalPages(Math.max(1, json.pagination?.totalPages ?? 1));
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error
              ? error.message
              : "Could not load donation requests.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchPendingRequests();
    return () => {
      active = false;
    };
  }, [currentPage]);

  return (
    <main className="container mx-auto max-w-6xl space-y-6 px-4 py-10 md:px-6">
      <header className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              Blood Donation Requests
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Browse open requests from people who need a blood donor.
            </p>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading pending requests...
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-10 text-center text-sm text-rose-700">
          {loadError}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-medium text-slate-800">
            No pending donation requests
          </p>
          <p className="mt-1 text-sm text-slate-500">
            New open requests will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {requests.map((request) => {
            const location = [
              request.recipientUpazila,
              request.recipientDistrict,
            ]
              .filter(Boolean)
              .join(", ");

            return (
              <article
                key={request._id}
                className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Recipient
                    </p>
                    <h2 className="mt-1 truncate text-lg font-semibold text-slate-950">
                      {request.recipientName}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-md bg-rose-50 px-2.5 py-1 text-sm font-bold text-rose-700">
                    {request.bloodGroup || "—"}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>
                      {location ||
                        request.hospitalName ||
                        "Location not provided"}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>
                      {[request.donationDate, request.donationTime]
                        .filter(Boolean)
                        .join(" · ") || "Date and time not provided"}
                    </span>
                  </p>
                </div>

                {request.requestMessage && (
                  <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">
                    {request.requestMessage}
                  </p>
                )}

                <div className="mt-auto pt-5">
                  <Button
                    className="w-full"
                    disabled={sessionPending}
                    render={
                      <Link
                        href={
                          isAuthenticated
                            ? `/donation-requests/${request._id}`
                            : "/login"
                        }
                      />
                    }
                    nativeButton={false}
                  >
                    View request
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-sm text-slate-500">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}