"use client";

import { Droplets } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const DISTRICT_UPAZILAS: Record<string, string[]> = {
  Dhaka: ["Dhamrai", "Dohar", "Keraniganj", "Nawabganj", "Savar"],
  Chattogram: [
    "Anwara",
    "Banshkhali",
    "Boalkhali",
    "Mirsharai",
    "Rangunia",
    "Sitakunda",
  ],
  Sylhet: [
    "Beanibazar",
    "Bishwanath",
    "Companiganj",
    "Golapganj",
    "Gowainghat",
    "Jaintiapur",
  ],
  Rajshahi: ["Bagha", "Bagmara", "Charghat", "Godagari", "Paba", "Puthia"],
  Khulna: ["Batiaghata", "Dacope", "Dumuria", "Koyra", "Paikgachha", "Rupsa"],
  Rangpur: [
    "Badarganj",
    "Gangachara",
    "Kaunia",
    "Mithapukur",
    "Pirgachha",
    "Pirganj",
  ],
  Gaibandha: [
    "Fulchhari",
    "Gaibandha Sadar",
    "Gobindaganj",
    "Palashbari",
    "Sadullapur",
    "Sundarganj",
  ],
  Barishal: [
    "Agailjhara",
    "Babuganj",
    "Bakerganj",
    "Banaripara",
    "Gaurnadi",
    "Muladi",
  ],
};

type SessionUser = {
  name?: string;
  email?: string;
  status?: "active" | "blocked";
};

export default function CreateDonationRequestPage() {
  const router = useRouter();

  const [requesterName, setRequesterName] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [userStatus, setUserStatus] = useState<"active" | "blocked">("active");

  const [recipientName, setRecipientName] = useState("");
  const [recipientDistrict, setRecipientDistrict] = useState("");
  const [recipientUpazila, setRecipientUpazila] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [bloodGroup, setBloodGroup] = useState<string>("A+");
  const [donationDate, setDonationDate] = useState("");
  const [donationTime, setDonationTime] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const applyUser = (u: SessionUser | null | undefined) => {
      if (!u) return;
      if (u.name) setRequesterName(u.name);
      if (u.email) setRequesterEmail(u.email);
      if (u.status === "blocked") setUserStatus("blocked");
      else if (u.status === "active") setUserStatus("active");
    };

    const rawUser =
      typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (rawUser) {
      try {
        applyUser(JSON.parse(rawUser) as SessionUser);
      } catch {
        // ignore invalid json
      }
    }

    fetch(`${API_BASE}/api/auth/me`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: SessionUser; data?: SessionUser } | null) => {
        const fetchedUser = data?.user ?? data?.data;
        if (fetchedUser) applyUser(fetchedUser);
      })
      .catch(() => {
        // ignore if endpoint isn't present
      });
  }, []);

  const upazilaOptions = useMemo(() => {
    if (!recipientDistrict) return [];
    return DISTRICT_UPAZILAS[recipientDistrict] ?? [];
  }, [recipientDistrict]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (userStatus === "blocked") {
      toast.error(
        "Blocked users are not able to create a donation request.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/donations`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requesterName,
          requesterEmail,
          recipientName,
          recipientDistrict,
          recipientUpazila,
          hospitalName,
          fullAddress,
          bloodGroup,
          donationDate,
          donationTime,
          requestMessage,
        }),
      });

      const json = (await res.json()) as {
        success?: boolean;
        message?: string;
      };

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to create donation request");
      }

      toast.success("Donation request created successfully!");
      router.push("/dashboard/my-donation-requests");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create request",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-primary">
          <Droplets className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-950">
            Create Donation Request
          </h1>
          <p className="text-sm text-slate-600">
            Provide recipient, hospital, and schedule details to request blood.
          </p>
        </div>
      </div>

      {userStatus === "blocked" && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          Your account is blocked. Only active users can create a donation request.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="requesterName"
              className="block text-sm font-medium text-slate-700"
            >
              Requester Name
            </label>
            <Input
              id="requesterName"
              value={requesterName}
              readOnly
              placeholder="Logged-in user name"
              className="bg-slate-50 text-slate-600"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="requesterEmail"
              className="block text-sm font-medium text-slate-700"
            >
              Requester Email
            </label>
            <Input
              id="requesterEmail"
              value={requesterEmail}
              readOnly
              placeholder="Logged-in user email"
              className="bg-slate-50 text-slate-600"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="recipientName"
              className="block text-sm font-medium text-slate-700"
            >
              Recipient Name
            </label>
            <Input
              id="recipientName"
              required
              placeholder="Enter recipient full name"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="bloodGroup"
              className="block text-sm font-medium text-slate-700"
            >
              Blood Group
            </label>
            <select
              id="bloodGroup"
              required
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="recipientDistrict"
              className="block text-sm font-medium text-slate-700"
            >
              Recipient District
            </label>
            <select
              id="recipientDistrict"
              required
              value={recipientDistrict}
              onChange={(e) => {
                setRecipientDistrict(e.target.value);
                setRecipientUpazila("");
              }}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select District</option>
              {Object.keys(DISTRICT_UPAZILAS).map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="recipientUpazila"
              className="block text-sm font-medium text-slate-700"
            >
              Recipient Upazila
            </label>
            <select
              id="recipientUpazila"
              required
              disabled={!recipientDistrict}
              value={recipientUpazila}
              onChange={(e) => setRecipientUpazila(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
            >
              <option value="">Select Upazila</option>
              {upazilaOptions.map((upazila) => (
                <option key={upazila} value={upazila}>
                  {upazila}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="hospitalName"
              className="block text-sm font-medium text-slate-700"
            >
              Hospital Name
            </label>
            <Input
              id="hospitalName"
              required
              placeholder="e.g. Dhaka Medical College Hospital"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="fullAddress"
              className="block text-sm font-medium text-slate-700"
            >
              Full Address Line
            </label>
            <Input
              id="fullAddress"
              required
              placeholder="e.g. Zahir Raihan Rd, Dhaka"
              value={fullAddress}
              onChange={(e) => setFullAddress(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="donationDate"
              className="block text-sm font-medium text-slate-700"
            >
              Donation Date
            </label>
            <Input
              id="donationDate"
              type="date"
              required
              value={donationDate}
              onChange={(e) => setDonationDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="donationTime"
              className="block text-sm font-medium text-slate-700"
            >
              Donation Time
            </label>
            <Input
              id="donationTime"
              type="time"
              required
              value={donationTime}
              onChange={(e) => setDonationTime(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="requestMessage"
            className="block text-sm font-medium text-slate-700"
          >
            Request Message
          </label>
          <textarea
            id="requestMessage"
            rows={4}
            required
            placeholder="Write why blood is needed in detail..."
            value={requestMessage}
            onChange={(e) => setRequestMessage(e.target.value)}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={submitting || userStatus === "blocked"}
          >
            {submitting ? "Submitting..." : "Request"}
          </Button>
        </div>
      </form>
    </div>
  );
}