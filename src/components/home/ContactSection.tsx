"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Mail, MapPin, PhoneCall, Send } from "lucide-react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function ContactSection() {
  const reduceMotion = useReducedMotion();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "");
    const email = String(formData.get("email") ?? "");
    const subject = String(formData.get("subject") ?? "Website enquiry");
    const message = String(formData.get("message") ?? "");
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;

    window.location.href = `mailto:support@bloodlink.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <section className="bg-slate-50 py-20 sm:py-24" id="contact">
      <div className="container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.5 }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
            We’re here to help
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Contact our team
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            Have a question about donating or using BloodLink? Send us a message
            or give our support team a call.
          </p>
        </motion.div>

        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <motion.div
            initial={{ opacity: 0, x: reduceMotion ? 0 : -18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reduceMotion ? 0 : 0.5 }}
            className="rounded-2xl bg-rose-700 p-7 text-white sm:p-9"
          >
            <h3 className="text-xl font-semibold">Get in touch</h3>
            <p className="mt-2 text-sm leading-6 text-rose-100">
              We’d love to hear from donors, volunteers, and anyone looking for
              a way to help.
            </p>
            <div className="mt-8 space-y-6">
              <a
                href="tel:+8801700000000"
                className="flex items-start gap-4 text-sm transition-opacity hover:opacity-80"
              >
                <PhoneCall className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  <span className="block font-medium">
                    Call our support team
                  </span>
                  <span className="mt-1 block text-rose-100">
                    +880 1700-000000
                  </span>
                </span>
              </a>
              <a
                href="mailto:support@bloodlink.org"
                className="flex items-start gap-4 text-sm transition-opacity hover:opacity-80"
              >
                <Mail className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  <span className="block font-medium">Email us</span>
                  <span className="mt-1 block text-rose-100">
                    support@bloodlink.org
                  </span>
                </span>
              </a>
              <div className="flex items-start gap-4 text-sm">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  <span className="block font-medium">Our community</span>
                  <span className="mt-1 block text-rose-100">
                    Dhaka, Bangladesh
                  </span>
                </span>
              </div>
            </div>
            <p className="mt-8 border-t border-rose-500 pt-5 text-xs leading-5 text-rose-100">
              For urgent medical needs, please contact your local hospital or
              emergency services.
            </p>
          </motion.div>

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, x: reduceMotion ? 0 : 18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reduceMotion ? 0 : 0.5 }}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <label
                htmlFor="contact-name"
                className="space-y-2 text-sm font-medium text-slate-700"
              >
                Your name
                <Input
                  id="contact-name"
                  name="name"
                  placeholder="Name"
                  autoComplete="name"
                  required
                  className="h-11"
                />
              </label>
              <label
                htmlFor="contact-email"
                className="space-y-2 text-sm font-medium text-slate-700"
              >
                Email address
                <Input
                  id="contact-email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="h-11"
                />
              </label>
            </div>
            <label
              htmlFor="contact-subject"
              className="mt-5 block space-y-2 text-sm font-medium text-slate-700"
            >
              Subject
              <Input
                id="contact-subject"
                name="subject"
                placeholder="How can we help?"
                required
                className="h-11"
              />
            </label>
            <label
              htmlFor="contact-message"
              className="mt-5 block space-y-2 text-sm font-medium text-slate-700"
            >
              Message
              <Textarea
                id="contact-message"
                name="message"
                placeholder="Write your message..."
                rows={5}
                required
                className="min-h-32 resize-y"
              />
            </label>
            <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button type="submit" size="lg" className="h-11 gap-2 px-5">
                Send a message
                <Send className="h-4 w-4" />
              </Button>
              <span className="text-xs text-slate-500">
                Opens your email app to send the message.
              </span>
            </div>
          </motion.form>
        </div>
      </div>
    </section>
  );
}
