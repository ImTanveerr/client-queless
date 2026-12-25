"use client";

import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

interface RatingStarsProps {
  value: number;
  /** When provided, the stars become clickable buttons. */
  onChange?: (value: number) => void;
  size?: "sm" | "md";
}

const RatingStars = ({ value, onChange, size = "sm" }: RatingStarsProps) => {
  const iconClass = size === "sm" ? "h-4 w-4" : "h-6 w-6";

  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        const icon = (
          <Star
            className={cn(
              iconClass,
              filled ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
            )}
          />
        );

        if (!onChange) return <span key={star}>{icon}</span>;

        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="rounded-sm p-0.5 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
          >
            {icon}
          </button>
        );
      })}
    </div>
  );
};

export default RatingStars;
