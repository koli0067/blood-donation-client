"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import locations from "@/data/bangladesh-locations.json";
import { authClient } from "@/lib/auth-client";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const SELECT_CLASS =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-50";

const LABEL_CLASS = "block space-y-2 text-sm font-medium text-slate-700";

type ProfileUser = {
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
};

type ProfileDraft = {
  name: string;
  bloodGroup: string;
  district: string;
  upazila: string;
};

function getProfileData(user: ProfileUser): ProfileDraft {
  return {
    name: user.name ?? "",
    bloodGroup: user.bloodGroup ?? "",
    district: user.district ?? "",
    upazila: user.upazila ?? "",
  };
}

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, router, session]);

  if (isPending) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading profile...
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <p className="text-sm text-slate-500">
          Redirecting to login...
        </p>
      </div>
    );
  }

  return <ProfileForm user={session.user as ProfileUser} />;
}

function ProfileForm({ user }: { user: ProfileUser }) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [draft, setDraft] = useState<ProfileDraft>(
    () => getProfileData(user),
  );

  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const saved = getProfileData(user);

  const values = isEditing ? draft : saved;

  const upazilas =
    locations.find((item) => item.name === values.district)?.upazilas ?? [];

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const startEditing = () => {
    setDraft(getProfileData(user));
    setAvatar(null);
    setPreview(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraft(getProfileData(user));
    setAvatar(null);
    setPreview(null);
    setIsEditing(false);
  };

  const handleAvatarChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image size must be less than 2MB.");
      event.target.value = "";
      return;
    }

    setAvatar(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!isEditing || isSaving) return;

    setIsSaving(true);

    try {
      let image = user.image ?? undefined;

      // Upload avatar if a new image is selected
      if (avatar) {
        const uploadData = new FormData();
        uploadData.set("image", avatar);

        const response = await fetch("/api/upload/avatar", {
          method: "POST",
          credentials: "include",
          body: uploadData,
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const result = (await response.json()) as {
          url?: string;
          error?: string;
        };

        if (!response.ok || !result.url) {
          throw new Error(
            result.error || "Could not upload avatar.",
          );
        }

        image = result.url;
      }

      // Email is intentionally excluded
      const { error } = await authClient.updateUser({
        name: draft.name.trim(),
        image,
        bloodGroup: draft.bloodGroup,
        district: draft.district,
        upazila: draft.upazila,
      } as Parameters<typeof authClient.updateUser>[0]);

      if (error) {
        throw new Error(
          error.message || "Could not update your profile.",
        );
      }

      toast.success("Profile updated successfully!");

      setAvatar(null);
      setPreview(null);
      setIsEditing(false);

      // Refresh session data
      await authClient.getSession();
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal information and profile details.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        {/* Profile Header */}
        <div className="flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="h-20 w-20 border-2 border-slate-200">
                <AvatarImage
                  src={preview || user.image || undefined}
                  alt={user.name}
                />
                <AvatarFallback className="text-xl font-semibold">
                  {user.name?.charAt(0).toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {values.name || "User"}
              </h2>
              <p className="text-sm text-slate-500">
                {user.email}
              </p>
            </div>
          </div>

          {/* Edit / Save Buttons */}
          {isEditing ? (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={cancelEditing}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              onClick={startEditing}
            >
              Edit Profile
            </Button>
          )}
        </div>

        {/* Avatar Upload */}
        {isEditing && (
          <div className="space-y-2">
            <label className={LABEL_CLASS}>
              Profile Picture
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                disabled={isSaving}
                className="h-11 cursor-pointer"
              />
            </label>

            <p className="text-xs text-slate-500">
              JPG, PNG or WEBP. Maximum size 2MB.
            </p>
          </div>
        )}

        {/* Profile Information */}
        <div>
          <h3 className="mb-5 text-base font-semibold text-slate-900">
            Personal Information
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Full Name */}
            <label className={LABEL_CLASS}>
              Full Name
              <Input
                value={values.name}
                disabled={!isEditing || isSaving}
                required
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    name: event.target.value,
                  })
                }
                className="h-11"
                placeholder="Enter your full name"
              />
            </label>

            {/* Email */}
            <label className={LABEL_CLASS}>
              Email Address
              <Input
                type="email"
                value={user.email}
                disabled
                readOnly
                className="h-11"
              />
              <span className="text-xs font-normal text-slate-400">
                Email address cannot be changed.
              </span>
            </label>

            {/* Blood Group */}
            <label className={LABEL_CLASS}>
              Blood Group
              <select
                value={values.bloodGroup}
                disabled={!isEditing || isSaving}
                required
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    bloodGroup: event.target.value,
                  })
                }
                className={SELECT_CLASS}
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

            {/* District */}
            <label className={LABEL_CLASS}>
              District
              <select
                value={values.district}
                disabled={!isEditing || isSaving}
                required
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    district: event.target.value,
                    upazila: "",
                  })
                }
                className={SELECT_CLASS}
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

            {/* Upazila */}
            <label className={LABEL_CLASS}>
              Upazila
              <select
                value={values.upazila}
                disabled={
                  !isEditing || isSaving || !values.district
                }
                required
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    upazila: event.target.value,
                  })
                }
                className={SELECT_CLASS}
              >
                <option value="" disabled>
                  Select upazila
                </option>

                {upazilas.map((upazila) => (
                  <option key={upazila} value={upazila}>
                    {upazila}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </form>
    </div>
  );
}