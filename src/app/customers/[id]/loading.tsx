import { Skeleton } from "@/components/ui/skeleton";

export default function CustomerDetailLoading() {
  return (
    <div className="w-full px-4 md:px-8 py-6 space-y-6 animate-in fade-in duration-500">
      {/* ── Back Navigation ── */}
      <Skeleton className="w-32 h-5 rounded-md" />

      {/* ── Hero / Header ── */}
      <div className="glass-card rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-start justify-between gap-6 relative border border-border/50">
        <div className="flex flex-col sm:flex-row items-start gap-6 relative z-10 w-full">
          <Skeleton className="w-20 h-20 rounded-2xl flex-shrink-0" />
          <div className="space-y-3 w-full">
            <div className="flex items-center gap-3 mb-2">
              <Skeleton className="w-48 h-9 rounded-lg" />
              <Skeleton className="w-20 h-6 rounded-full" />
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Skeleton className="w-32 h-5 rounded-md" />
              <Skeleton className="w-32 h-5 rounded-md" />
              <Skeleton className="w-40 h-5 rounded-md" />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 relative z-10 w-full md:w-auto">
          <Skeleton className="w-full sm:w-36 h-10 rounded-xl" />
          <Skeleton className="w-full sm:w-32 h-10 rounded-xl" />
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card rounded-2xl p-5 flex items-center gap-4 border border-border/50">
            <Skeleton className="w-12 h-12 rounded-xl flex-shrink-0" />
            <div className="space-y-2 w-full">
              <Skeleton className="w-24 h-3 rounded-md" />
              <Skeleton className="w-20 h-6 rounded-md" />
              {i === 3 && <Skeleton className="w-32 h-2 rounded-md" />}
            </div>
          </div>
        ))}
      </div>

      {/* ── Detailed Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-border/50 space-y-4">
            <Skeleton className="w-40 h-6 rounded-md mb-4" />
            <Skeleton className="w-full h-4 rounded-md" />
            <Skeleton className="w-[90%] h-4 rounded-md" />
            <Skeleton className="w-[95%] h-4 rounded-md" />
            <Skeleton className="w-[80%] h-4 rounded-md pt-4" />
            <Skeleton className="w-full h-4 rounded-md" />
          </div>
          
          <div className="glass-card rounded-2xl p-6 border border-border/50">
            <Skeleton className="w-48 h-6 rounded-md mb-4" />
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-border/50">
                  <div className="flex items-center gap-4">
                    <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
                    <div className="space-y-2">
                      <Skeleton className="w-40 h-4 rounded-md" />
                      <Skeleton className="w-24 h-3 rounded-md" />
                    </div>
                  </div>
                  <Skeleton className="w-10 h-4 rounded-md" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-border/50">
            <Skeleton className="w-36 h-6 rounded-md mb-4" />
            <div className="flex items-center gap-4 mb-4">
              <Skeleton className="w-12 h-12 rounded-full flex-shrink-0" />
              <div className="space-y-2 w-full">
                <Skeleton className="w-32 h-5 rounded-md" />
                <Skeleton className="w-24 h-3 rounded-md" />
              </div>
            </div>
            <div className="space-y-3 pt-4 border-t border-border/50">
              <Skeleton className="w-48 h-4 rounded-md" />
              <Skeleton className="w-40 h-4 rounded-md" />
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 border border-border/50">
            <Skeleton className="w-40 h-5 rounded-md mb-3" />
            <div className="space-y-2">
              <Skeleton className="w-full h-3 rounded-md" />
              <Skeleton className="w-[90%] h-3 rounded-md" />
              <Skeleton className="w-[70%] h-3 rounded-md" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
