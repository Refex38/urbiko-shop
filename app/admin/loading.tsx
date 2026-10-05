export default function AdminLoading() {
  return (
    <div className="bg-black min-h-screen text-white pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="animate-pulse">
          {/* Header Skeleton */}
          <div className="h-10 bg-[#1a1a1a] w-1/4 rounded mb-8"></div>
          
          {/* Stats Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-6 h-32">
                <div className="h-4 bg-[#1a1a1a] w-1/2 rounded mb-4"></div>
                <div className="h-8 bg-[#1a1a1a] w-1/3 rounded"></div>
              </div>
            ))}
          </div>

          {/* Table Skeleton */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-6">
            <div className="h-6 bg-[#1a1a1a] w-1/4 rounded mb-6"></div>
            
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex justify-between items-center border-b border-[#1a1a1a] pb-4">
                  <div className="h-4 bg-[#1a1a1a] w-1/4 rounded"></div>
                  <div className="h-4 bg-[#1a1a1a] w-1/4 rounded"></div>
                  <div className="h-4 bg-[#1a1a1a] w-1/6 rounded"></div>
                  <div className="h-6 bg-[#1a1a1a] w-12 rounded-full"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
