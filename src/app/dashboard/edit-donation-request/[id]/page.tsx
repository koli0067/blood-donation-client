"use client";

import { ArrowLeft, Droplets, Save } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import locations from "@/data/bangladesh-locations.json";
import { authClient } from "@/lib/auth-client";

type DonationRequest = {
  recipientName?: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  hospitalName?: string;
  fullAddress?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  requestMessage?: string;
};

type RequestForm = Required<DonationRequest>;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const DONATIONS_API = `${API_BASE}/api/admin/donations`;
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const EMPTY_FORM: RequestForm = {
  recipientName: "",
  recipientDistrict: "",
  recipientUpazila: "",
  hospitalName: "",
  fullAddress: "",
  bloodGroup: "",
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

export default function EditDonationRequestPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user;

  const [form, setForm] = useState<RequestForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!sessionPending && !user) {
      router.replace("/login");
    }
  }, [router, sessionPending, user]);

  const selectedDistrict = locations.find(
    (district) => district.name === form.recipientDistrict,
  );
  const upazilaOptions = useMemo(
    () => selectedDistrict?.upazilas ?? [],
    [selectedDistrict],
  );
  const backHref =
    user?.role === "admin"
      ? "/dashboard/all-blood-donation-request"
      : "/dashboard/my-donation-requests";

  useEffect(() => {
    if (sessionPending || !user) return;

    let active = true;

    const loadRequest = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("bloodlink_jwt_token")
            : null;

        const response = await fetch(
          `${DONATIONS_API}/${encodeURIComponent(id)}`,
          {
            credentials: "include",
            cache: "no-store",
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          },
        );

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const json = (await response.json()) as {
          success?: boolean;
          data?: DonationRequest;
          message?: string;
        };

        if (!response.ok || !json.success || !json.data) {
          throw new Error(
            json.message || "Could not load this donation request.",
          );
        }

        if (active) {
          setForm({
            recipientName: json.data.recipientName ?? "",
            recipientDistrict: json.data.recipientDistrict ?? "",
            recipientUpazila: json.data.recipientUpazila ?? "",
            hospitalName: json.data.hospitalName ?? "",
            fullAddress: json.data.fullAddress ?? "",
            bloodGroup: json.data.bloodGroup ?? "",
            donationDate: json.data.donationDate?.slice(0, 10) ?? "",
            donationTime: json.data.donationTime ?? "",
            requestMessage: json.data.requestMessage ?? "",
          });
        }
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

  const updateField = <K extends keyof RequestForm>(
    key: K,
    value: RequestForm[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sessionPending || !user) {
      router.replace("/login");
      return;
    }

    setSaving(true);

   try {
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem("bloodlink_jwt_token")
          : null;

      const response = await fetch(
        `${DONATIONS_API}/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(form),
        },
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const json = (await response.json()) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !json.success) {
        throw new Error(
          json.message || "Could not update this donation request.",
        );
      }

      toast.success("Donation request updated successfully.");
      router.push(backHref);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update this donation request.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (sessionPending || !user) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Redirecting to login...
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading donation request...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-rose-200 bg-white p-6">
        <p className="text-sm text-rose-700">{loadError}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(backHref)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to requests
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              Edit Donation Request
            </h1>
            <p className="text-sm text-slate-600">
              Update the request details below.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(backHref)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to requests
        </Button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="recipientName"
              className="text-sm font-medium text-slate-700"
            >
              Recipient Name
            </label>
            <Input
              id="recipientName"
              required
              value={form.recipientName}
              onChange={(event) =>
                updateField("recipientName", event.currentTarget.value)
              }
            />
          </div>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Blood Group
            <select
              required
              value={form.bloodGroup}
              onChange={(event) =>
                updateField("bloodGroup", event.currentTarget.value)
              }
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            District
            <select
              required
              value={form.recipientDistrict}
              onChange={(event) => {
                updateField("recipientDistrict", event.currentTarget.value);
                updateField("recipientUpazila", "");
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="" disabled>
                Select district
              </option>
              {locations.map((district) => (
                <option key={district.id} value={district.name}>
                  {district.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            Upazila
            <select
              required
              disabled={!selectedDistrict}
              value={form.recipientUpazila}
              onChange={(event) =>
                updateField("recipientUpazila", event.currentTarget.value)
              }
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:bg-slate-50"
            >
              <option value="" disabled>
                {selectedDistrict ? "Select upazila" : "Choose district first"}
              </option>
              {upazilaOptions.map((upazila) => (
                <option key={upazila} value={upazila}>
                  {upazila}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="hospitalName"
              className="text-sm font-medium text-slate-700"
            >
              Hospital Name
            </label>
            <Input
              id="hospitalName"
              required
              value={form.hospitalName}
              onChange={(event) =>
                updateField("hospitalName", event.currentTarget.value)
              }
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="fullAddress"
              className="text-sm font-medium text-slate-700"
            >
              Full Address
            </label>
            <Input
              id="fullAddress"
              required
              value={form.fullAddress}
              onChange={(event) =>
                updateField("fullAddress", event.currentTarget.value)
              }
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="donationDate"
              className="text-sm font-medium text-slate-700"
            >
              Donation Date
            </label>
            <Input
              id="donationDate"
              required
              type="date"
              value={form.donationDate}
              onChange={(event) =>
                updateField("donationDate", event.currentTarget.value)
              }
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="donationTime"
              className="text-sm font-medium text-slate-700"
            >
              Donation Time
            </label>
            <Input
              id="donationTime"
              required
              type="time"
              value={form.donationTime}
              onChange={(event) =>
                updateField("donationTime", event.currentTarget.value)
              }
            />
          </div>
        </div>

        <label className="block space-y-1.5 text-sm font-medium text-slate-700">
          Request Message
          <textarea
            required
            rows={4}
            value={form.requestMessage}
            onChange={(event) =>
              updateField("requestMessage", event.currentTarget.value)
            }
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </label>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving || sessionPending}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}