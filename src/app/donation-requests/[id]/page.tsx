"use client";

import {
  ArrowLeft,
  Droplets,
  Hospital,
  LoaderCircle,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

type DonationRequest = {
  _id: string;
  requesterId?: string;
  requesterName?: string;
  requesterEmail?: string;
  recipientName: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  hospitalName?: string;
  fullAddress?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  requestMessage?: string;
  status?: string;
  donorInfo?: {
    name?: string;
    email?: string;
  } | null;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const DONATIONS_API = `${API_BASE}/api/admin/donations`;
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

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  inprogress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  canceled: "bg-rose-100 text-rose-800",
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  message?: string;
};

async function readApiResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    !contentType.includes("application/json") &&
    !contentType.includes("+json")
  ) {
    const body = await response.text();
    if (response.ok && !body.trim()) return { success: true };
    return {
      success: false,
      message: response.ok
        ? "The server returned a non-JSON response."
        : `Request failed (${response.status}).`,
    };
  }

  try {
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return { success: false, message: "The server returned invalid JSON." };
    }
    return payload as ApiResponse<T>;
  } catch {
    return { success: false, message: "The server returned invalid JSON." };
  }
}

function formatDate(value?: string) {
  if (!value) return "Not specified";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(date);
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="break-words text-sm font-medium text-slate-900">
        {value?.trim() || "Not provided"}
      </dd>
    </div>
  );
}

export default function DonationRequestDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [responding, setResponding] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const user = session?.user;

  useEffect(() => {
    if (!sessionPending && !user) {
      router.replace("/login");
    }
  }, [router, sessionPending, user]);

  useEffect(() => {
    if (sessionPending || !user) return;

    let active = true;

    const loadRequest = async () => {
      setLoading(true);
      setLoadError("");

      try {
       const response = await fetch(
          `${DONATIONS_API}/${encodeURIComponent(id)}`,
          {
            credentials: "include",
            cache: "no-store",
            headers: getAuthHeaders(),
          },
        );
        const json = await readApiResponse<DonationRequest>(response);

        if (response.status === 401) {
          if (active) {
            router.replace("/login");
          }
          return;
        }

        if (!response.ok || !json.success || !json.data) {
          throw new Error(
            json.message || "Could not load this donation request.",
          );
        }

        if (active) setRequest(json.data);
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error
              ? error.message
              : "Could not load this donation request.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRequest();
    return () => {
      active = false;
    };
  }, [id, router, sessionPending, user]);

  const isOwnRequest = Boolean(
    request &&
      user &&
      ((request.requesterId &&
        String(request.requesterId) === String(user.id)) ||
        (request.requesterEmail &&
          request.requesterEmail.trim().toLowerCase() ===
            user.email.trim().toLowerCase())),
  );

  const respondToRequest = async () => {
    if (!session || !user || !request || request.status !== "pending") return;
    if (isOwnRequest) return;

    setResponding(true);
    try {
       const response = await fetch(
        `${DONATIONS_API}/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            status: "inprogress",
            donorInfo: {
              name: user.name,
              email: user.email,
            },
          }),
        },
      );

      if (response.status === 401) {
        setConfirmOpen(false);
        router.replace("/login");
        return;
      }

      const json = await readApiResponse<never>(response);

      if (!response.ok || json.success === false) {
        throw new Error(json.message || "Could not respond to this request.");
      }

      setRequest((current) =>
        current
          ? {
              ...current,
              status: "inprogress",
              donorInfo: { name: user.name, email: user.email },
            }
          : current,
      );
      toast.success("You responded to this donation request.");
      setConfirmOpen(false);
      router.push("/donation-requests");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not respond to this request.",
      );
    } finally {
      setResponding(false);
    }
  };

  const role = user?.role?.toLowerCase();
  const isStaff = role === "admin" || role === "volunteer";
  const backPath = isStaff
    ? "/dashboard/all-donation-requests"
    : "/dashboard/my-donation-requests";
  const backLabel = isStaff
    ? "Back to all requests"
    : "Back to my requests";

  if (sessionPending || !user) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Redirecting to login...
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading donation request...
        </div>
      </main>
    );
  }

  if (loadError || !request) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-4 rounded-2xl border border-rose-200 bg-white p-6">
          <p className="text-sm text-rose-700">
            {loadError || "This donation request could not be found."}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={sessionPending}
            onClick={() => router.push(backPath)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {backLabel}
          </Button>
        </div>
      </main>
    );
  }

  const location = [request.recipientUpazila, request.recipientDistrict]
    .filter(Boolean)
    .join(", ");
  const status = request.status || "unknown";

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm text-slate-500">Donation request</p>
            <h1 className="text-2xl font-bold text-slate-950">
              {request.recipientName}
            </h1>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${
            STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700"
          }`}
        >
          {status}
        </span>
      </div>

      <section className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            Patient and donation
          </h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Recipient" value={request.recipientName} />
            <Detail label="Blood group" value={request.bloodGroup} />
            <Detail label="Location" value={location} />
            <Detail
              label="Donation date"
              value={formatDate(request.donationDate)}
            />
            <Detail label="Donation time" value={request.donationTime} />
          </dl>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
            <Hospital className="h-5 w-5 text-primary" />
            Hospital
          </h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2">
            <Detail label="Hospital name" value={request.hospitalName} />
            <Detail label="Full address" value={request.fullAddress} />
          </dl>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="text-lg font-semibold text-slate-950">
            Request message
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {request.requestMessage?.trim() || "No additional message."}
          </p>
        </div>

        <div className="grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
              <UserRound className="h-5 w-5 text-primary" />
              Requester
            </h2>
            <dl className="mt-4 space-y-4">
              <Detail label="Name" value={request.requesterName} />
              <Detail label="Email" value={request.requesterEmail} />
            </dl>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Assigned donor
            </h2>
            <dl className="mt-4 space-y-4">
              <Detail label="Name" value={request.donorInfo?.name} />
              <Detail label="Email" value={request.donorInfo?.email} />
            </dl>
          </div>
        </div>
      </section>

      {status === "pending" && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div>
            <h2 className="font-semibold text-slate-950">Can you donate?</h2>
            <p className="mt-1 text-sm text-slate-600">
              Respond to let the requester know you can help.
            </p>
          </div>
          {isOwnRequest ? (
            <Button type="button" disabled>
              This is your own request
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={responding || sessionPending}
            >
              I can donate — respond to request
            </Button>
          )}
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={sessionPending}
          onClick={() => router.push(backPath)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {backLabel}
        </Button>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-support-title"
            aria-describedby="confirm-support-description"
            className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close confirmation"
              disabled={responding}
              onClick={() => setConfirmOpen(false)}
              className="absolute right-4 top-4"
            >
              <X className="h-5 w-5" />
            </Button>

            <p className="text-xs font-bold tracking-[0.18em] text-rose-600">
              STEP UP FOR SOMEONE
            </p>
            <h2
              id="confirm-support-title"
              className="mt-3 text-2xl font-bold text-slate-950"
            >
              Confirm your support
            </h2>
            <p
              id="confirm-support-description"
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              Your details will be shared with the requester so they can
              coordinate with you.
            </p>

            <div className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="supporter-name"
                  className="text-sm font-medium text-slate-700"
                >
                  Your name
                </label>
                <Input
                  id="supporter-name"
                  value={user.name}
                  readOnly
                  className="bg-slate-50"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="supporter-email"
                  className="text-sm font-medium text-slate-700"
                >
                  Your email
                </label>
                <Input
                  id="supporter-email"
                  type="email"
                  value={user.email}
                  readOnly
                  className="bg-slate-50"
                />
              </div>
            </div>

            <Button
              type="button"
              disabled={responding}
              aria-busy={responding}
              onClick={respondToRequest}
              className="mt-6 h-11 w-full bg-rose-600 text-white hover:bg-rose-700"
            >
              {responding ? (
                <>
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  Confirming...
                </>
              ) : (
                "Confirm donation ->"
              )}
            </Button>
          </section>
        </div>
      )}
    </main>
  );
}