"use client";

import { ArrowRight, Droplet, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { issueJwtToken } from "@/lib/jwt";

type AuthUserWithMeta = {
  id?: string;
  email?: string;
  role?: string | null;
  status?: string | null;
};

export default function LoginPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      const { data, error } = await authClient.signIn.email({
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
      });

      if (error) {
        toast.error(error.message || "Could not log in. Check your details.");
        return;
      }

      const authUser = data?.user as AuthUserWithMeta | undefined;
      if (authUser?.status === "blocked") {
        toast.warning(
          "Your account status is currently blocked. Some actions may be restricted.",
        );
      }

      const rawRole = authUser?.role;
      const role =
        rawRole === "volunteer" || rawRole === "admin" ? rawRole : "donor";

      if (authUser?.id && authUser?.email) {
        await issueJwtToken({
          id: authUser.id,
          email: authUser.email,
          role,
        });
      }

      toast.success(`Logged in as ${role}.`);
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-rose-50 via-white to-orange-50 px-4 py-12 sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xl font-bold tracking-tight"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Droplet className="h-5 w-5 fill-current" />
            </span>
            <span>
              Blood<span className="text-primary">Link</span>
            </span>
          </Link>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-950">
            Welcome back
          </h1>
          <p className="mt-2 text-slate-600">
            Log in to continue helping your community.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-rose-100 bg-white p-6 shadow-lg shadow-rose-900/5 sm:p-8"
        >
          <label
            htmlFor="login-email"
            className="block space-y-2 text-sm font-medium text-slate-700"
          >
            Email address
            <Input
              id="login-email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              className="h-11"
            />
          </label>
          <label
            htmlFor="login-password"
            className="block space-y-2 text-sm font-medium text-slate-700"
          >
            Password
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="h-11"
            />
          </label>
          
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="h-12 w-full gap-2"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Logging in...
              </>
            ) : (
              <>
                Log in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
          <p className="text-center text-sm text-slate-600">
            New to BloodLink?{" "}
            <Link
              href="/register"
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}