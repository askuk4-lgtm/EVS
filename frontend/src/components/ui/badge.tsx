import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.09em] whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-lime/30 bg-lime/10 text-lime",
        secondary: "border-border bg-surface-2 text-muted",
        cyan: "border-cyan/30 bg-cyan/10 text-cyan",
        warning: "border-orange/30 bg-orange/10 text-orange",
        critical: "border-rose/30 bg-rose/10 text-rose",
        anomaly: "border-amber/30 bg-amber/10 text-amber",
        outline: "border-border-strong bg-transparent text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
