import Link from "next/link";
import { Droplet, PhoneCall, Mail, MapPin } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/40 text-foreground">
      <div className="container mx-auto px-4 py-12 md:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Info */}
          <div className="space-y-3">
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
            <p className="text-sm leading-relaxed text-muted-foreground">
              A community-driven blood donation platform bridging donors,
              volunteers, and patients in urgent need.
            </p>
            {/* X Logo (rebrand) */}
            <div className="pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Follow us on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-current"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/donation-requests"
                  className="hover:text-primary transition-colors"
                >
                  Donation Requests
                </Link>
              </li>
              <li>
                <Link
                  href="/donation-requests"
                  className="hover:text-primary transition-colors"
                >
                  Search Donors
                </Link>
              </li>
              <li>
                <Link
                  href="/funding"
                  className="hover:text-primary transition-colors"
                >
                  Funding
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Action */}
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">
              Get Involved
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/register"
                  className="hover:text-primary transition-colors"
                >
                  Join as a Donor
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-primary transition-colors"
                >
                  Login
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-primary transition-colors"
                >
                  Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/#contact"
                  className="hover:text-primary transition-colors"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">
              Emergency Desk
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-primary shrink-0" />
                <span>+880 1700-000000</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary shrink-0" />
                <span>support@bloodlink.org</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary shrink-0" />
                <span>Dhaka, Bangladesh</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t pt-6 text-center text-xs text-muted-foreground sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>© {currentYear} BloodLink. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">
            Built to connect life-saving donors with patients in need.
          </p>
        </div>
      </div>
    </footer>
  );
}