"use client";

import { AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const roleDetails = {
  donor: {
    title: "Donor dashboard",
    description:
      "Manage your donor profile and stay connected with people who need blood.",
  },
  volunteer: {
    title: "Volunteer dashboard",
    description:
      "Your volunteer workspace is ready for creating and managing blood donation requests.",
  },
  admin: {
    title: "Admin dashboard",
    description:
      "Your admin workspace is ready for user, request, and content management.",
  },
} as const;

type UserRole = keyof typeof roleDetails;

type SessionUserWithMeta = {
  name?: string | null;
  email?: string | null;
  role?: string | null;
  status?: string | null;
};

function getUserRole(role: string | null | undefined): UserRole {
  return role === "volunteer" || role === "admin" ? role : "donor";
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, router, session]);

  if (isPending || !session) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          Checking your account...
        </p>
      </main>
    );
  }

  const user = session.user as SessionUserWithMeta;
  const role = getUserRole(user.role);
  const details = roleDetails[role];
  const isBlocked = user.status === "blocked";

  return (
    <main className="flex-1 bg-gradient-to-br from-rose-50 via-white to-orange-50 px-4 py-16">
      <section className="mx-auto max-w-2xl rounded-2xl border border-rose-100 bg-white p-8 shadow-lg shadow-rose-900/5 sm:p-10">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-primary">
          <ShieldCheck className="h-6 w-6" />
        </span>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
            {role} account
          </p>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isBlocked
                ? "bg-red-100 text-red-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {isBlocked ? "blocked" : "active"}
          </span>
        </div>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          {details.title}
        </h1>

        <p className="mt-3 leading-7 text-slate-600">
          Welcome, {user.name || user.email}. {details.description}
        </p>

        {isBlocked && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <p>
              Your account is currently <strong>blocked</strong>. Creating or
              managing actions is restricted until an admin sets your status
              back to active.
            </p>
          </div>
        )}

        <Button
          render={<Link href="/donation-requests" />}
          nativeButton={false}
          className="mt-7 gap-2"
        >
          View donation requests
          <ArrowRight className="h-4 w-4" />
        </Button>
      </section>
    </main>
  );
}