"use client";

export function RouteLoadingView({ label = "Loading workspace..." }: { label?: string }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Header status banner */}
      <div className="surface-card rounded-2xl p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-11 w-11 shrink-0 flex items-center justify-center">
            <span
              className="absolute inset-0 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: "var(--accent)", borderTopColor: "transparent" }}
            />
            <span
              className="h-3 w-3 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--accent)" }}
            />
          </div>
          <div>
            <div className="text-sm font-semibold">{label}</div>
            <div className="text-xs text-secondary mt-0.5">
              Syncing live records from local database & agent pipeline
            </div>
          </div>
        </div>
        <span className="accent-pill rounded-full px-3 py-1 text-[11px] font-medium hidden sm:inline-flex">
          JobPilot AI
        </span>
      </div>

      {/* Skeleton KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="surface-card rounded-xl p-4 space-y-2.5">
            <div className="h-3 w-24 rounded surface-subcard animate-pulse" />
            <div className="h-8 w-16 rounded surface-subcard animate-pulse" />
            <div className="h-2.5 w-28 rounded surface-subcard animate-pulse" />
          </div>
        ))}
      </div>

      {/* Skeleton Content Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((panel) => (
          <div key={panel} className="surface-card rounded-xl p-5 space-y-4">
            <div className="h-4 w-40 rounded surface-subcard animate-pulse" />
            <div className="space-y-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="surface-subcard rounded-lg p-3.5 space-y-2 animate-pulse">
                  <div className="h-3.5 w-3/4 rounded bg-white/5" />
                  <div className="h-2.5 w-1/2 rounded bg-white/5" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
