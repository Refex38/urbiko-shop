export default function CatalogLoading() {
  return (
    <div className="bg-black min-h-screen text-white pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="animate-pulse">
          {/* Header Skeleton */}
          <div className="h-10 bg-[#1a1a1a] w-1/3 rounded mb-8"></div>
          
          {/* Filters Skeleton */}
          <div className="flex gap-4 mb-12 overflow-x-auto">
            <div className="h-10 bg-[#1a1a1a] w-24 rounded-full"></div>
            <div className="h-10 bg-[#1a1a1a] w-24 rounded-full"></div>
            <div className="h-10 bg-[#1a1a1a] w-24 rounded-full"></div>
            <div className="h-10 bg-[#1a1a1a] w-24 rounded-full"></div>
          </div>

          {/* Grid Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg overflow-hidden">
                <div className="aspect-square bg-[#111]"></div>
                <div className="p-5">
                  <div className="h-6 bg-[#1a1a1a] w-3/4 rounded mb-4"></div>
                  <div className="flex justify-between items-center">
                    <div className="h-6 bg-[#1a1a1a] w-1/3 rounded"></div>
                    <div className="h-8 bg-[#1a1a1a] w-1/4 rounded-full"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
