import { cn } from "@/lib/utils"

interface TokenBadgeProps {
  tokenNumber?: number | null
  tokenCode?: string | null
  size?: "sm" | "lg"
  className?: string
}

/** Visit token: big number to be called by, plus the unique code for check-in. */
const TokenBadge = ({ tokenNumber, tokenCode, size = "sm", className }: TokenBadgeProps) => {
  if (!tokenNumber) return <span className="text-xs text-muted-foreground">—</span>

  return (
    <div className={cn("inline-flex flex-col items-start leading-tight", className)}>
      <span
        className={cn(
          "rounded-md bg-primary/10 font-bold tabular-nums text-primary",
          size === "lg" ? "px-3 py-1 text-2xl" : "px-2 py-0.5 text-sm",
        )}
        aria-label={`Token number ${tokenNumber}`}
      >
        #{tokenNumber}
      </span>
      {tokenCode && <span className="mt-0.5 font-mono text-[10px] text-muted-foreground">{tokenCode}</span>}
    </div>
  )
}

export default TokenBadge
