import { cn } from "@/lib/cn";

export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-3 text-fg", className)}>
      <img
        src="/icon.svg"
        alt="MonitorB3 Sentinel — ScienceBit"
        referrerPolicy="no-referrer"
        className="size-10 shrink-0 rounded-xl border border-border-2 bg-surface-2 object-cover shadow-sm"
      />
      <div className="flex flex-col justify-center leading-tight">
        <img
          src={compact ? "/sciencebit-compact.svg" : "/sciencebit-logo.svg"}
          alt="ScienceBit Computer"
          referrerPolicy="no-referrer"
          className="h-4 w-auto object-contain object-left"
        />
        <span className="mt-0.5 text-sm font-extrabold tracking-tight text-fg whitespace-nowrap">
          Monitor<span className="text-brand">B3</span>{" "}
          <span className="font-semibold text-muted">Sentinel</span>
        </span>
      </div>
    </div>
  );
}
