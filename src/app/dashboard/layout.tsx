"use client";

import {
  Droplet,
  HeartHandshake,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient } from "@/lib/auth-client";

type Role = "donor" | "volunteer" | "admin";

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
};

type SessionUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
  status?: string | null;
};

const ROLE_NAV_ITEMS: Record<Role, NavItem[]> = {
  donor: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "Create Request",
      href: "/dashboard/create-donation-request",
      icon: PlusCircle,
    },
    {
      label: "My Donation Requests",
      href: "/dashboard/my-donation-requests",
      icon: HeartHandshake,
    },
    { label: "Profile", href: "/dashboard/profile", icon: User },
    { label: "Funding", href: "/funding", icon: Wallet },
  ],
  volunteer: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "Create Request",
      href: "/dashboard/create-donation-request",
      icon: PlusCircle,
    },
    {
      label: "All Request",
      href: "/dashboard/all-blood-donation-request",
      icon: ListChecks,
    },
    { label: "Profile", href: "/dashboard/profile", icon: User },
    { label: "Funding", href: "/funding", icon: Wallet },
  ],
  admin: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "All Request",
      href: "/dashboard/all-blood-donation-request",
      icon: ListChecks,
    },
    {
      label: "Create Request",
      href: "/dashboard/create-donation-request",
      icon: PlusCircle,
    },
    { label: "All Users", href: "/dashboard/all-users", icon: Users },
    { label: "Profile", href: "/dashboard/profile", icon: User },
    { label: "Funding", href: "/funding", icon: Wallet },
  ],
};

function isRole(rawRole: unknown): rawRole is Role {
  return rawRole === "admin" || rawRole === "volunteer" || rawRole === "donor";
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { data: session, isPending } = authClient.useSession();
  const user = (session?.user ?? null) as SessionUser | null;

  const role = isRole(user?.role) ? user.role : null;
  const navItems = role ? ROLE_NAV_ITEMS[role] : [];
  const isAdminOnlyRoute = pathname.startsWith("/dashboard/all-users");
  const isUnauthorizedRoute = Boolean(user) && isAdminOnlyRoute && role !== "admin";

  // login না থাকলে login পেজে পাঠাবে
  useEffect(() => {
    if (!isPending && !user && !isLoggingOut) {
      router.replace("/login");
      return;
    }

    if (!isPending && user && isAdminOnlyRoute && role !== "admin") {
      router.replace("/dashboard");
    }
  }, [isAdminOnlyRoute, isLoggingOut, isPending, role, router, user]);

const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(error.message || "Could not log out. Please try again.");
        return;
      }
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("bloodlink_jwt_token");
      }
      setMobileOpen(false);
      toast.success("Logged out successfully");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not log out. Please try again.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 px-5">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Droplet className="h-4 w-4 fill-current" />
            </span>
            <span>
              Blood<span className="text-primary">Link</span>
            </span>
          </Link>
          {role ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary ring-1 ring-rose-200/80">
              <ShieldCheck className="h-3.5 w-3.5" />
              {role}
            </span>
          ) : (
            <span
              role="status"
              className="ml-auto h-5 w-16 animate-pulse rounded-full bg-slate-100"
            >
              <span className="sr-only">Loading role</span>
            </span>
          )}
        </div>

        <nav className="space-y-1 p-3">
          {role ? (
            navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })
          ) : (
            <div role="status" className="space-y-2 px-3 py-2">
              <span className="sr-only">Loading dashboard navigation</span>
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-9 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          )}
        </nav>
      </div>

      <div className="border-t border-slate-200/80 p-3">
        {user && (
          <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-slate-50 p-2.5">
            <Avatar className="h-9 w-9 border">
              <AvatarImage
                src={user.image ?? undefined}
                alt={user.name || "User"}
              />
              <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                {(user.name || user.email || "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {user.name || "User"}
              </p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
        )}

        <Button
          variant="outline"
          disabled={isLoggingOut}
          onClick={handleLogout}
          className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50/60">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/90 bg-white md:block">
        <div className="sticky top-0 h-screen">{renderSidebarBody()}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur md:hidden">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Droplet className="h-4 w-4 fill-current text-primary" />
            <span>Dashboard</span>
            {role ? (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium capitalize text-primary">
                {role}
              </span>
            ) : (
              <span
                role="status"
                className="h-5 w-14 animate-pulse rounded-full bg-slate-100"
              >
                <span className="sr-only">Loading role</span>
              </span>
            )}
          </div>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open dashboard menu"
                />
              }
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Dashboard Navigation</SheetTitle>
              </SheetHeader>
              {renderSidebarBody()}
            </SheetContent>
          </Sheet>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {isPending || !user || isUnauthorizedRoute ? (
            <div className="rounded-xl border border-slate-200/80 bg-white p-6 text-sm text-slate-500">
              {isUnauthorizedRoute ? "Redirecting..." : "Loading dashboard..."}
            </div>
          ) : (
            <motion.div
              key={pathname}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.3 }}
            >
              {children}
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}