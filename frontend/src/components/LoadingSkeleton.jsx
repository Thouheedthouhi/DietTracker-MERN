export default function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="md:ml-64 p-6">
        {/* Header Skeleton */}
        <div className="mb-8">
          <div className="h-8 bg-white/10 rounded-lg w-64 mb-2 animate-pulse"></div>
          <div className="h-4 bg-white/5 rounded w-48 animate-pulse"></div>
        </div>

        {/* Stats Cards Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="w-8 h-8 bg-white/20 rounded-lg"></div>
                <div className="w-4 h-4 bg-white/10 rounded"></div>
              </div>
              <div className="h-8 bg-white/20 rounded w-20 mb-2"></div>
              <div className="h-3 bg-white/10 rounded w-16"></div>
            </div>
          ))}
        </div>

        {/* Main Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart Skeleton */}
          <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 animate-pulse">
            <div className="h-6 bg-white/20 rounded w-32 mb-6"></div>
            <div className="h-64 bg-white/5 rounded-xl"></div>
          </div>

          {/* Activity Skeleton */}
          <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 animate-pulse">
            <div className="h-6 bg-white/20 rounded w-40 mb-6"></div>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-white/20 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-white/20 rounded w-32 mb-2"></div>
                    <div className="h-3 bg-white/10 rounded w-24"></div>
                  </div>
                  <div className="h-4 bg-white/10 rounded w-16"></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Progress Bars Skeleton */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="h-4 bg-white/20 rounded w-24"></div>
                <div className="h-4 bg-white/10 rounded w-12"></div>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2">
                <div className="bg-white/20 h-2 rounded-full w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}