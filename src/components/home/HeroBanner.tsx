"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Droplet,
  HeartHandshake,
  HeartPulse,
  Search,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HeroBanner() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-rose-50 via-white to-orange-50">
      <div className="absolute -left-24 top-12 -z-10 h-64 w-64 rounded-full bg-rose-100/70 blur-3xl" />
      <div className="absolute -right-20 bottom-0 -z-10 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="container mx-auto grid min-h-[570px] items-center gap-12 px-4 py-16 md:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.6, ease: "easeOut" }}
          className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-100 bg-white/80 px-4 py-2 text-sm font-medium text-rose-800 shadow-sm">
            <HeartHandshake className="h-4 w-4 text-primary" />
            <span>A community that shows up for one another</span>
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Your one donation can be{" "}
            <span className="text-primary">someone’s tomorrow.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg lg:mx-0">
            Find blood donors near you, respond to urgent requests, and make
            every act of generosity count. A few minutes can change a life.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Button
              render={<Link href="/register" />}
              nativeButton={false}
              size="lg"
              className="h-12 gap-2 px-6"
            >
              Join as a donor
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              render={<Link href="/donation-requests" />}
              nativeButton={false}
              variant="outline"
              size="lg"
              className="h-12 gap-2 border-slate-200 bg-white px-6"
            >
              <Search className="h-4 w-4" />
              Search Donors
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-slate-600 lg:justify-start">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Find help in your community
            </span>
            <span className="inline-flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-primary" />
              Give when it matters most
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: reduceMotion ? 0 : 0.7,
            delay: reduceMotion ? 0 : 0.12,
            ease: "easeOut",
          }}
          className="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center"
          aria-hidden="true"
        >
          <div className="absolute inset-5 rounded-full border border-dashed border-rose-200" />
          <div className="absolute inset-12 rounded-full bg-gradient-to-br from-rose-100 to-orange-100 shadow-inner" />
          <div className="relative flex h-48 w-48 items-center justify-center rounded-full bg-gradient-to-br from-rose-600 to-red-700 shadow-2xl shadow-rose-900/20 sm:h-56 sm:w-56">
            <Droplet className="h-28 w-28 fill-white text-white sm:h-32 sm:w-32" />
            <span className="absolute bottom-7 text-xs font-bold uppercase tracking-[0.2em] text-rose-100">
              Give blood
            </span>
          </div>

          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute left-0 top-[22%] flex items-center gap-3 rounded-2xl border border-rose-100 bg-white p-3.5 shadow-lg shadow-rose-900/5 sm:left-2"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-primary">
              <HeartPulse className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                A life-changing gift
              </span>
              <span className="text-xs text-slate-500">
                One donor at a time
              </span>
            </span>
          </motion.div>

          <motion.div
            animate={reduceMotion ? undefined : { y: [0, 8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute bottom-[17%] right-0 flex items-center gap-3 rounded-2xl border border-rose-100 bg-white p-3.5 shadow-lg shadow-rose-900/5 sm:right-1"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <UsersRound className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                Stronger together
              </span>
              <span className="text-xs text-slate-500">Help starts nearby</span>
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
