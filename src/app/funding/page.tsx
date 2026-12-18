"use client";

import { HeartHandshake, LoaderCircle, Plus, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

type Contribution = {
  _id?: string;
  donorName?: string;
  donorEmail?: string;
  amount: number | string;
  currency?: string;
  createdAt?: string;
  date?: string;
};

type FundingData = {
  contributions?: Contribution[];
  fundings?: Contribution[];
  totalAmount?: number;
  totalCount?: number;
  currency?: string;
  pagination?: { total?: number };
};

type FundingResponse = {
  success?: boolean;
  data?: Contribution[] | FundingData;
  totalAmount?: number;
  totalCount?: number;
  currency?: string;
  message?: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function readJson<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    !contentType.includes("application/json") &&
    !contentType.includes("+json")
  ) {
    throw new Error(
      response.ok
        ? "The funding service returned an unexpected response."
        : `Funding request failed (${response.status}).`,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("The funding service returned invalid JSON.");
  }
}

function formatCurrency(amount: number, currency: string) {
  const normalizedCurrency = currency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: normalizedCurrency,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("en-US")} ${normalizedCurrency}`;
  }
}

function formatDate(value?: string) {
  if (!value) return "—";
  const datePart = value.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return datePart;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 10);
}

function getInitials(name?: string, email?: string) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.[0] || email?.[0] || "D").toUpperCase();
}

export default function FundingPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user;

  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [giveFundOpen, setGiveFundOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    const loadFunding = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await fetch(`${API_BASE}/api/funding`, {
          credentials: "include",
        });
        const json = await readJson<FundingResponse>(response);

        if (!response.ok || json.success === false) {
          throw new Error(json.message || "Could not load community funding.");
        }

        const data = json.data;
        const records = Array.isArray(data)
          ? data
          : (data?.contributions ?? data?.fundings);
        if (!records) {
          throw new Error(
            "The funding response did not include contributions.",
          );
        }

        const sum = records.reduce(
          (total, contribution) => total + Number(contribution.amount || 0),
          0,
        );
        const total =
          !data || Array.isArray(data) ? undefined : data.totalAmount;
        const count =
          !data || Array.isArray(data)
            ? undefined
            : (data.totalCount ?? data.pagination?.total);
        const selectedCurrency =
          (!data || Array.isArray(data) ? undefined : data.currency) ||
          records.find((item) => item.currency)?.currency ||
          json.currency ||
          "USD";

        if (active) {
          setContributions(records);
          setTotalAmount(
            Number.isFinite(Number(json.totalAmount ?? total))
              ? Number(json.totalAmount ?? total)
              : sum,
          );
          setTotalCount(json.totalCount ?? count ?? records.length);
          setCurrency(selectedCurrency);
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error
              ? error.message
              : "Could not load community funding.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFunding();
    return () => {
      active = false;
    };
  }, []);

  const openGiveFund = () => {
    if (sessionPending) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setGiveFundOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) {
      setGiveFundOpen(false);
      router.push("/login");
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a valid contribution amount.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/funding/create-checkout-session`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: numericAmount,
            donorName: user.name,
            donorEmail: user.email,
          }),
        },
      );
      const json = await readJson<{
        success?: boolean;
        data?: { url?: string };
        url?: string;
        message?: string;
      }>(response);

      if (!response.ok || json.success === false) {
        throw new Error(json.message || "Could not start the checkout.");
      }

      const checkoutUrl = json.data?.url ?? json.url;
      if (!checkoutUrl) {
        throw new Error("The checkout response did not include a payment URL.");
      }

      window.location.assign(checkoutUrl);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not start the checkout.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container mx-auto max-w-6xl flex-1 space-y-8 px-4 py-10 md:px-6">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-700">
            SMALL GIFTS, BIG IMPACT
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Community funding
          </h1>
          <p className="mt-2 text-slate-600">
            Every contribution helps keep lifesaving work moving.
          </p>
        </div>
        <Button
          type="button"
          disabled={sessionPending}
          onClick={openGiveFund}
          className="h-11 bg-rose-700 px-5 text-white hover:bg-rose-800"
        >
          <Plus className="mr-1 h-4 w-4" />
          Give a fund
        </Button>
      </header>

      <section className="flex flex-wrap items-end justify-between gap-5 rounded-2xl bg-gradient-to-r from-rose-700 to-red-600 p-6 text-white shadow-lg shadow-rose-900/10 sm:p-8">
        <div>
          <p className="text-sm font-medium text-rose-100">
            Total community contributions
          </p>
          <p className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            {loading ? "—" : formatCurrency(totalAmount, currency)}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-rose-100">
          <HeartHandshake className="h-5 w-5" />
          <span>Raised by people like you</span>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-lg font-semibold text-slate-950">
            Recent contributions
          </h2>
          <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            {totalCount.toLocaleString()} total
          </span>
        </div>

        {loadError ? (
          <p className="p-8 text-center text-sm text-rose-700">{loadError}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold sm:px-6">
                    Contributor
                  </th>
                  <th className="px-5 py-3 font-semibold sm:px-6">Amount</th>
                  <th className="px-5 py-3 font-semibold sm:px-6">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-10 text-center text-slate-500 sm:px-6"
                    >
                      Loading contributions...
                    </td>
                  </tr>
                ) : contributions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-10 text-center text-slate-500 sm:px-6"
                    >
                      No contributions yet. Your support can start the story.
                    </td>
                  </tr>
                ) : (
                  contributions.map((contribution, index) => {
                    const donorName = contribution.donorName?.trim() || "Donor";
                    const donorEmail = contribution.donorEmail?.trim() || "—";
                    return (
                      <tr
                        key={
                          contribution._id ||
                          `${donorEmail}-${contribution.createdAt || index}`
                        }
                      >
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-sm font-bold text-rose-700">
                              {getInitials(donorName, donorEmail)}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-slate-900">
                                {donorName}
                              </span>
                              <span className="block truncate text-xs text-slate-500">
                                {donorEmail}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-900 sm:px-6">
                          {formatCurrency(
                            Number(contribution.amount) || 0,
                            contribution.currency || currency,
                          )}
                        </td>
                        <td className="px-5 py-4 text-slate-600 sm:px-6">
                          {formatDate(
                            contribution.createdAt || contribution.date,
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {giveFundOpen && user && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="give-fund-title"
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close funding form"
              disabled={submitting}
              onClick={() => setGiveFundOpen(false)}
              className="absolute right-4 top-4"
            >
              <X className="h-5 w-5" />
            </Button>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
              <Users className="h-5 w-5" />
            </div>
            <h2
              id="give-fund-title"
              className="mt-4 text-2xl font-bold text-slate-950"
            >
              Give a fund
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Your contribution supports lifesaving work in the community.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label
                htmlFor="fund-amount"
                className="block space-y-2 text-sm font-medium text-slate-700"
              >
                Contribution amount (USD)
                <Input
                  id="fund-amount"
                  name="amount"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  autoFocus
                  value={amount}
                  onChange={(event) => setAmount(event.currentTarget.value)}
                  placeholder="25.00"
                />
              </label>
              <Button
                type="submit"
                disabled={submitting}
                className="h-11 w-full bg-rose-700 text-white hover:bg-rose-800"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Preparing checkout...
                  </>
                ) : (
                  "Continue to payment"
                )}
              </Button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
