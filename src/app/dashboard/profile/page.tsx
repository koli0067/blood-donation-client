"use client";

import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import locations from "@/data/bangladesh-locations.json";
import { authClient } from "@/lib/auth-client";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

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

export default function ProfilePage() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending || !session) {
    return <p className="text-sm text-slate-500">Loading profile...</p>;
  }

  return <ProfileForm user={session.user as ProfileUser} />;
}

function ProfileForm({ user }: { user: ProfileUser }) {
  const saved = {
    name: user.name ?? "",
    bloodGroup: user.bloodGroup ?? "",
    district: user.district ?? "",
    upazila: user.upazila ?? "",
  };

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState(saved);
  const [avatar, setAvatar] = useState<File | null>(null);

  // edit mode এ draft, না হলে database এর data
  const values = isEditing ? draft : saved;
  const upazilas =
    locations.find((item) => item.name === values.district)?.upazilas ?? [];

  const startEditing = () => {
    setDraft(saved);
    setAvatar(null);
    setIsEditing(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isEditing) return;
    setIsSaving(true);

    try {
      let image = user.image ?? undefined;

      if (avatar) {
        const uploadData = new FormData();
        uploadData.set("image", avatar);
        const response = await fetch("/api/upload/avatar", {
          method: "POST",
          body: uploadData,
        });
        const result = (await response.json()) as {
          url?: string;
          error?: string;
        };
        if (!response.ok || !result.url) {
          throw new Error(result.error || "Could not upload your avatar.");
        }
        image = result.url;
      }

      // email পাঠানো হচ্ছে না, তাই বদলাবে না
      const { error } = await authClient.updateUser({
        ...draft,
        image,
      } as Parameters<typeof authClient.updateUser>[0]);

      if (error) {
        toast.error(error.message || "Could not update your profile.");
        return;
      }

      toast.success("Profile updated");
      setIsEditing(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border">
            <AvatarImage src={user.image ?? undefined} alt={user.name} />
            <AvatarFallback>{user.name?.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold text-slate-950">My profile</h1>
        </div>

        {isEditing ? (
          <div className="flex gap-2">
            <Button
              key="cancel"
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </Button>
            <Button key="save" type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </div>
        ) : (
          <Button key="edit" type="button" onClick={startEditing}>
            Edit
          </Button>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={LABEL_CLASS}>
          Full name
          <Input
            value={values.name}
            disabled={!isEditing}
            required
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="h-11"
          />
        </label>

        <label className={LABEL_CLASS}>
          Email address
          <Input value={user.email} disabled readOnly className="h-11" />
        </label>

        <label className={LABEL_CLASS}>
          Blood group
          <select
            value={values.bloodGroup}
            disabled={!isEditing}
            required
            onChange={(e) =>
              setDraft({ ...draft, bloodGroup: e.target.value })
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

        <label className={LABEL_CLASS}>
          District
          <select
            value={values.district}
            disabled={!isEditing}
            required
            onChange={(e) =>
              setDraft({ ...draft, district: e.target.value, upazila: "" })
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

        <label className={LABEL_CLASS}>
          Upazila
          <select
            value={values.upazila}
            disabled={!isEditing || !values.district}
            required
            onChange={(e) => setDraft({ ...draft, upazila: e.target.value })}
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

        {isEditing && (
          <label className={LABEL_CLASS}>
            New avatar (optional)
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
              className="h-11"
            />
          </label>
        )}
      </div>
    </form>
  );
}