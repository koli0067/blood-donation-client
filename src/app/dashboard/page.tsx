"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import AdminOverview from "@/components/dashboard/AdminOverview";
import DonorOverview from "@/components/dashboard/DonorOverview";
import VolunteerOverview from "@/components/dashboard/VolunteerOverview";
import { authClient } from "@/lib/auth-client";

function DashboardLoading({ label = "Loading dashboard..." }: { label?: string }) {
  return (
    <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200/90 bg-white p-8 text-center text-sm text-slate-500">
      {label}
    </div>
  );
}

export default function DashboardOverviewPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, router, session]);

  if (isPending) {
    return <DashboardLoading />;
  }

  if (!session) {
    return <DashboardLoading label="Redirecting to login..." />;
  }
 
 switch (session.user.role) {
    case "admin":
      return <AdminOverview />;
    case "volunteer":
      return <VolunteerOverview />;
    case "donor":
      return <DonorOverview />;
    default:
      return <DashboardLoading />;
  }
}