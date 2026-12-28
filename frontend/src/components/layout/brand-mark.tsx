import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect x="1" y="1" width="30" height="30" rx="7" stroke="#B7F33B" strokeOpacity="0.45" />
      <path d="M16 6.5L25.5 25H21.1L16 14.6L10.9 25H6.5L16 6.5Z" fill="#B7F33B" />
      <path d="M12.6 21.2H19.4" stroke="#0A0C0B" strokeWidth="1.6" />
      <circle cx="24.5" cy="8.5" r="1.6" fill="#42CBE0" />
    </svg>
  );
}

export function BrandWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <BrandMark />
      {!compact && (
        <div className="flex flex-col leading-none min-w-0">
          <span className="text-[15px] font-bold tracking-[0.2em] text-foreground">AERONICS</span>
          <span className="mt-1 text-[9px] font-medium tracking-[0.12em] text-subtle uppercase">
            Sense · Think · Adapt · Breathe
          </span>
        </div>
      )}
    </div>
  );
}
