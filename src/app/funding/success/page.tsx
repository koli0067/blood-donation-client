"use client";

import { CheckCircle2, HeartHandshake, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type VerifiedPayment = {
  amount?: number | string;
  currency?: string;
  transactionId?: string;
  paymentIntentId?: string;
  sessionId?: string;
};

type VerifyResponse = {
  success?: boolean;
  data?: VerifiedPayment;
  amount?: number | string;
  currency?: string;
  transactionId?: string;
  paymentIntentId?: string;
  message?: string;
};

type PaymentState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; payment: VerifiedPayment; sessionId: string };

async function readJson<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    !contentType.includes("application/json") &&
    !contentType.includes("+json")
  ) {
    throw new Error(
      response.ok
        ? "The funding service returned an unexpected response."
        : `Payment verification failed (${response.status}).`,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("The funding service returned invalid JSON.");
  }
}

function formatCurrency(amount: number | string | undefined, currency = "USD") {
  if (amount === undefined || !Number.isFinite(Number(amount))) {
    return "Amount unavailable";
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toLocaleString("en-US")} ${currency.toUpperCase()}`;
  }
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() ?? "";
  const [paymentState, setPaymentState] = useState<PaymentState>({
    status: "loading",
  });

  useEffect(() => {
    let active = true;

    const verifyPayment = async () => {
      if (!sessionId) {
        setPaymentState({
          status: "error",
          message: "No payment session was found in the return URL.",
        });
        return;
      }

      setPaymentState({ status: "loading" });
      try {
        const token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("bloodlink_jwt_token")
            : null;

        const params = new URLSearchParams({ session_id: sessionId });
        const response = await fetch(
          `${API_BASE}/api/funding/verify?${params.toString()}`,
          {
            credentials: "include",
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          },
        );
        const json = await readJson<VerifyResponse>(response);

        if (!response.ok || json.success === false) {
          throw new Error(json.message || "Could not verify your payment.");
        }

        const payment =
          json.data ??
          ({
            amount: json.amount,
            currency: json.currency,
            transactionId: json.transactionId,
            paymentIntentId: json.paymentIntentId,
          } satisfies VerifiedPayment);

        if (active) {
          setPaymentState({ status: "success", payment, sessionId });
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error
              ? error.message
              : "Could not verify your payment.";
          setPaymentState({ status: "error", message });
          toast.error(message);
        }
      }
    };

    verifyPayment();
    return () => {
      active = false;
    };
  }, [sessionId]);

  return (
    <main className="container mx-auto flex flex-1 items-center justify-center px-4 py-12 md:px-6">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200/90 bg-white p-7 text-center shadow-lg shadow-rose-900/5 sm:p-10">
        {paymentState.status === "loading" ? (
          <>
            <LoaderCircle className="mx-auto h-10 w-10 animate-spin text-rose-700" />
            <h1 className="mt-5 text-2xl font-bold text-slate-950">
              Confirming your contribution
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Please wait while we verify your payment.
            </p>
          </>
        ) : paymentState.status === "error" ? (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <HeartHandshake className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-slate-950">
              Payment verification needs attention
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {paymentState.message}
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
              Payment confirmed
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-950">
              Thank you for your support!
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Your contribution helps keep lifesaving work moving.
            </p>
            <div className="mt-7 rounded-xl bg-slate-50 p-5 text-left">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-slate-600">Amount</span>
                <span className="font-semibold text-slate-950">
                  {formatCurrency(
                    paymentState.payment.amount,
                    paymentState.payment.currency,
                  )}
                </span>
              </div>
              <div className="mt-3 border-t border-slate-200 pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Transaction ID
                </p>
                <p className="mt-1 break-all font-mono text-xs text-slate-700">
                  {paymentState.payment.transactionId ||
                    paymentState.payment.paymentIntentId ||
                    paymentState.payment.sessionId ||
                    paymentState.sessionId}
                </p>
              </div>
            </div>
          </>
        )}

        <Button
          className="mt-7"
          render={<Link href="/funding" />}
          nativeButton={false}
        >
          Back to funding
        </Button>
      </section>
    </main>
  );
}

function SuccessFallback() {
  return (
    <main className="container mx-auto flex flex-1 items-center justify-center px-4 py-12 md:px-6">
      <p className="text-sm text-slate-500">Loading payment confirmation...</p>
    </main>
  );
}

export default function FundingSuccessPage() {
  return (
    <Suspense fallback={<SuccessFallback />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
