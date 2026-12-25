import { getIconComponent } from "@/lib/iconMapper";
import { cn } from "@/lib/utils";
import { createElement } from "react";

interface StatsCardProps {
    title : string;
    value : string | number;
    iconName : string;
    description ?: string
    className ?: string;
}

const StatsCard = ({ title, value, iconName, description, className }: StatsCardProps) => {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-3.5 sm:p-5 shadow-[0_1px_2px_0_rgb(15_23_42/0.04)] transition-shadow hover:shadow-md",
        className,
      )}
    >
      {/* soft corner glow */}
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/10 blur-2xl transition-opacity group-hover:opacity-80" aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">{title}</p>
          <p className="truncate text-2xl font-bold sm:text-3xl tracking-tight tabular-nums">{value}</p>
        </div>
        <span className="hidden h-10 w-10 shrink-0 min-[400px]:flex items-center justify-center rounded-xl bg-primary/10 text-primary">
          {createElement(getIconComponent(iconName), { className: "h-5 w-5" })}
        </span>
      </div>
      {description && <p className="relative mt-2 text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}

export default StatsCard
