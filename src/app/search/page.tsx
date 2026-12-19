"use client";

import {
  Droplet,
  LoaderCircle,
  Mail,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import locations from "@/data/bangladesh-locations.json";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

type Donor = {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
  bloodGroup: string;
  district: string;
  upazila: string;
};

type DonorSearchResponse = {
  success?: boolean;
  data?: Donor[];
  message?: string;
};

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "D"
  );
}

export default function SearchDonorsPage() {
  const [bloodGroup, setBloodGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [donors, setDonors] = useState<Donor[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedDistrict = locations.find((item) => item.name === district);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasSearched(true);
    setLoading(true);
    setError("");
    setDonors([]);

    try {
      const params = new URLSearchParams({ bloodGroup, district, upazila });
      const response = await fetch(
        `${API_BASE}/api/admin/users/search?${params.toString()}`,
        { cache: "no-store" },
      );
      const contentType =
        response.headers.get("content-type")?.toLowerCase() ?? "";

      if (
        !contentType.includes("application/json") &&
        !contentType.includes("+json")
      ) {
        throw new Error(
          response.ok
            ? "The donor search service returned an unexpected response."
            : `Donor search failed (${response.status}).`,
        );
      }

      const json = (await response.json()) as DonorSearchResponse;
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Could not search for donors.");
      }

      setDonors(
        (json.data ?? []).filter(
          (donor) => donor.role === "donor" && donor.status !== "blocked",
        ),
      );
    } catch (searchError) {
      setError(
        searchError instanceof Error
          ? searchError.message
          : "Could not search for donors. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50/70">
      <div className="container mx-auto max-w-6xl space-y-8 px-4 py-10 md:px-6 lg:py-14">
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary shadow-sm">
            <Droplet className="h-3.5 w-3.5 fill-current" />
            Find support nearby
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Search blood donors
          </h1>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-slate-600">
            Choose a blood group and location to find active donors in your
            community.
          </p>
        </header>

        <form
          onSubmit={handleSearch}
          className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="grid gap-5 md:grid-cols-3">
            <label
              htmlFor="search-blood-group"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Blood Group
              <select
                id="search-blood-group"
                required
                value={bloodGroup}
                onChange={(event) => setBloodGroup(event.currentTarget.value)}
                className="relative z-50 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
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
              htmlFor="search-district"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              District
              <select
                id="search-district"
                required
                value={district}
                onChange={(event) => {
                  setDistrict(event.currentTarget.value);
                  setUpazila("");
                }}
                className="relative z-50 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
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

            <label
              htmlFor="search-upazila"
              className="space-y-2 text-sm font-medium text-slate-700"
            >
              Upazila
              <select
                id="search-upazila"
                required
                disabled={!selectedDistrict}
                value={upazila}
                onChange={(event) => setUpazila(event.currentTarget.value)}
                className="relative z-50 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-50"
              >
                <option value="" disabled>
                  {selectedDistrict
                    ? "Select upazila"
                    : "Choose a district first"}
                </option>
                {selectedDistrict?.upazilas.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-6 flex justify-center md:justify-end">
            <Button
              type="submit"
              disabled={loading}
              size="lg"
              className="h-11 w-full gap-2 px-6 sm:w-auto"
            >
              {loading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {loading ? "Searching..." : "Search donors"}
            </Button>
          </div>
        </form>

        {loading && (
          <output
            className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-8 text-sm text-slate-600 shadow-sm"
            aria-live="polite"
          >
            <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
            Searching for matching donors...
          </output>
        )}

        {!loading && error && (
          <div
            className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
            role="alert"
          >
            <p className="font-semibold">We couldn’t complete the search.</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {!loading && hasSearched && !error && donors.length === 0 && (
          <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-10 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-primary">
              <Users className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No donors found
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Try another blood group or nearby location.
            </p>
          </div>
        )}

        {!loading && hasSearched && !error && donors.length > 0 && (
          <section aria-live="polite">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">
                  Matching donors
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Donors matching your selected blood group and location.
                </p>
              </div>
              <span className="rounded-full bg-rose-50 px-3 py-1 text-sm font-semibold text-primary">
                {donors.length} {donors.length === 1 ? "donor" : "donors"}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {donors.map((donor) => (
                <article
                  key={donor._id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-50 text-sm font-bold text-primary ring-1 ring-rose-100">
                      {getInitials(donor.name)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-950">
                        {donor.name}
                      </h3>
                      <a
                        href={`mailto:${donor.email}`}
                        className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-slate-600 hover:text-primary"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{donor.email}</span>
                      </a>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-sm font-semibold text-rose-700">
                      <Droplet className="h-4 w-4 fill-current" />
                      {donor.bloodGroup}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">
                        {[donor.upazila, donor.district]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
