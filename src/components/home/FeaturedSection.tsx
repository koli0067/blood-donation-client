"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ClipboardList,
  HeartHandshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

const features = [
  {
    icon: MapPin,
    title: "Find donors nearby",
    description:
      "Search for people by blood group and location to make it easier to find help close to home.",
  },
  {
    icon: ClipboardList,
    title: "Share a clear request",
    description:
      "Post the details of a blood need so willing donors can understand when and where support is needed.",
  },
  {
    icon: ShieldCheck,
    title: "Give with care",
    description:
      "Connect directly with the community and always confirm medical and donation details with the care team.",
  },
];

export default function FeaturedSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="py-20 sm:py-24" id="how-it-works">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.5 }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
            How BloodLink helps
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            A little connection can make a big difference
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            BloodLink brings donors and people seeking support together with
            simple tools built around community care.
          </p>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.45,
                  delay: reduceMotion ? 0 : index * 0.1,
                }}
                className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-primary">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-slate-950">
                  {feature.title}
                </h3>
                <p className="mt-2 min-h-20 leading-6 text-slate-600">
                  {feature.description}
                </p>
              </motion.article>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.45 }}
          className="mt-12 flex flex-col items-center justify-between gap-5 rounded-2xl bg-rose-50 px-6 py-7 sm:flex-row sm:px-9"
        >
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
              <HeartHandshake className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-950">
                Ready to be there for someone?
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Register as a donor or look for a donor in your area.
              </p>
            </div>
          </div>
          <Link
            href="/donation-requests"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            Explore requests
            <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
