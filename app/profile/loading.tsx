export default function ProfileLoading() {
  return (
    <div className="bg-black min-h-screen text-white pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="animate-pulse">
          {/* Header Skeleton */}
          <div className="flex items-center gap-6 mb-12 bg-[#0a0a0a] p-6 rounded-2xl border border-[#1a1a1a]">
            <div className="w-24 h-24 bg-[#1a1a1a] rounded-full"></div>
            <div className="space-y-3 flex-1">
              <div className="h-8 bg-[#1a1a1a] w-1/3 rounded"></div>
              <div className="h-4 bg-[#1a1a1a] w-1/4 rounded"></div>
            </div>
          </div>
          
          {/* Content Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-4">
              <div className="h-40 bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg"></div>
            </div>
            
            <div className="lg:col-span-2 space-y-6">
              <div className="h-6 bg-[#1a1a1a] w-1/4 rounded mb-4"></div>
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-6 h-32"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
