"use client";

import { ArrowRight, Droplet, ImagePlus, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import locations from "@/data/bangladesh-locations.json";
import { authClient } from "@/lib/auth-client";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const DEFAULT_AVATAR_URL = "https://placehold.co/200x200/png?text=Donor";

type AvatarUploadResponse = {
  url?: string;
  error?: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedDistrict = locations.find((item) => item.name === district);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      let avatarUrl = DEFAULT_AVATAR_URL;

      if (avatar) {
        try {
          const uploadData = new FormData();
          uploadData.set("image", avatar);
          const uploadResponse = await fetch("/api/upload/avatar", {
            method: "POST",
            body: uploadData,
          });
          const uploadResult =
            (await uploadResponse.json()) as AvatarUploadResponse;

          if (uploadResponse.ok && uploadResult.url) {
            avatarUrl = uploadResult.url;
          } else {
            toast.warning(
              "ImgBB is currently unavailable. Using a default avatar for now.",
            );
          }
        } catch {
          toast.warning(
            "ImgBB is currently unavailable. Using a default avatar for now.",
          );
        }
      }

      const { error } = await authClient.signUp.email({
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        password,
        image: avatarUrl,
        bloodGroup: String(formData.get("bloodGroup") ?? ""),
        district,
        upazila,
      });

      if (error) {
        toast.error(error.message || "Could not create your account.");
        return;
      }

      toast.success("Account created. Welcome to BloodLink!");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 bg-gradient-to-br from-rose-50 via-white to-orange-50 px-4 py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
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
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Join the donor community
          </h1>
          <p className="mt-2 text-slate-600">
            Create an account and be there when someone needs you.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-rose-100 bg-white p-6 shadow-lg shadow-rose-900/5 sm:p-9"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label
              htmlFor="register-name"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Full name
              <Input
                id="register-name"
                name="name"
                placeholder="Your name"
                autoComplete="name"
                required
                className="h-11"
              />
            </label>
            <label
              htmlFor="register-email"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Email address
              <Input
                id="register-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="h-11"
              />
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label
              htmlFor="register-blood-group"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Blood group
              <select
                id="register-blood-group"
                name="bloodGroup"
                required
                defaultValue=""
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
              >
                <option value="" disabled>
                  Select blood group
                </option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </label>
            <label
              htmlFor="register-district"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              District
              <select
                id="register-district"
                name="district"
                value={district}
                onChange={(event) => {
                  setDistrict(event.currentTarget.value);
                  setUpazila("");
                }}
                required
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
              >
                <option value="" disabled>
                  Select district
                </option>
                {locations.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label
            htmlFor="register-upazila"
            className="block space-y-2 text-sm font-medium text-slate-700"
          >
            Upazila
            <select
              id="register-upazila"
              name="upazila"
              required
              disabled={!selectedDistrict}
              value={upazila}
              onChange={(event) => setUpazila(event.currentTarget.value)}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="" disabled>
                {selectedDistrict
                  ? "Select upazila"
                  : "Choose a district first"}
              </option>
              {selectedDistrict?.upazilas.map((upazila) => (
                <option key={upazila} value={upazila}>
                  {upazila}
                </option>
              ))}
            </select>
          </label>

          <div>
            <label
              htmlFor="register-avatar"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Avatar image (optional)
            </label>
            <label
              htmlFor="register-avatar"
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-600 transition-colors hover:border-primary hover:bg-rose-50/50"
            >
              <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate">
                {avatar?.name || "Choose JPG, PNG, or WebP (up to 5 MB)"}
              </span>
              <input
                id="register-avatar"
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setAvatar(event.currentTarget.files?.[0] ?? null)
                }
                className="sr-only"
              />
            </label>
            <p className="mt-1.5 text-xs text-slate-500">
              Your image is uploaded securely to ImgBB. If ImgBB is unavailable,
              a default avatar will be used.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label
              htmlFor="register-password"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Password
              <Input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="h-11"
              />
            </label>
            <label
              htmlFor="register-confirm-password"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Confirm password
              <Input
                id="register-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="h-11"
              />
            </label>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="h-12 w-full gap-2"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create donor account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>

          <p className="text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-primary hover:underline"
            >
              Log in
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}