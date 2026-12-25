import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"
import Link from "next/link"

/** "Q" monogram whose tail is a forward arrow: the queue, skipped. */
export const BrandMark = ({ className }: { className?: string }) => (
  <span
    className={cn(
      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-primary text-white shadow-md shadow-teal-600/25",
      className,
    )}
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.6 15.4A7 7 0 1 0 12 19" />
      <path d="M14 15l4.5 4.5" />
      <path d="M18.5 15.5v4h-4" />
    </svg>
  </span>
)

interface BrandLogoProps {
  className?: string
  /** For dark backgrounds (footer, dashboard sidebar). */
  inverted?: boolean
  href?: string
}

const BrandLogo = ({ className, inverted = false, href = "/" }: BrandLogoProps) => (
  <Link href={href} className={cn("group flex items-center gap-2.5", className)} aria-label={`${BRAND.name} home`}>
    <BrandMark className="transition-transform group-hover:scale-105" />
    <span className={cn("text-lg font-bold tracking-tight", inverted ? "text-white" : "text-foreground")}>
      {BRAND.name}
    </span>
  </Link>
)

export default BrandLogo
