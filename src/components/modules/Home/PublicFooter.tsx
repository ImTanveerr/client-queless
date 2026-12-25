import { Mail, MapPin, Phone } from "lucide-react"
import { BRAND } from "@/lib/brand"
import Link from "next/link"
import BrandLogo from "./BrandLogo"

const COLUMNS = [
  {
    title: "Services",
    links: [
      { href: "/consultation", label: "Book a doctor" },
      { href: "/diagnostics", label: "Diagnostics" },
      { href: "/medicine", label: "Medicine" },
      { href: "/health-plans", label: "Health plans" },
    ],
  },
  {
    title: "For patients",
    links: [
      { href: "/register", label: "Create an account" },
      { href: "/login", label: "Log in" },
      { href: "/dashboard/my-appointments", label: "My appointments" },
      { href: "/dashboard/my-prescriptions", label: "My prescriptions" },
    ],
  },
  {
    title: "Community",
    links: [
      { href: "/ngos", label: "Partner NGOs" },
      { href: "/consultation", label: "Our doctors" },
    ],
  },
]

const PublicFooter = () => (
  <footer className="border-t bg-slate-950 text-slate-300">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
      <div className="space-y-4 lg:col-span-2">
        <BrandLogo inverted />
        <p className="max-w-sm text-sm leading-relaxed text-slate-400">
          Book trusted doctors, get a serial number for your visit, and keep your prescriptions and health records in one secure place.
        </p>
        <ul className="space-y-2 text-sm text-slate-400">
          <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-400" /> Dhaka, Bangladesh</li>
          <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal-400" /> +880 1700-000000</li>
          <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal-400" /> {BRAND.supportEmail}</li>
        </ul>
      </div>

      {COLUMNS.map((column) => (
        <div key={column.title}>
          <h2 className="mb-4 text-sm font-semibold text-white">{column.title}</h2>
          <ul className="space-y-2.5">
            {column.links.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="text-sm text-slate-400 transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>

    <div className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
        <p>Not for medical emergencies — call 999 in an emergency.</p>
      </div>
    </div>
  </footer>
)

export default PublicFooter
