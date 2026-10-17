export default function AdminLoading() {
  return (
    <div className="bg-black min-h-screen text-white pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="animate-pulse">
          <div className="h-8 bg-[#1a1a1a] w-1/4 rounded-sm mb-8"></div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card-urbiko rounded-sm p-6 h-32">
                <div className="h-4 bg-[#1a1a1a] w-1/2 rounded-sm mb-4"></div>
                <div className="h-7 bg-[#1a1a1a] w-1/3 rounded-sm"></div>
              </div>
            ))}
          </div>

          <div className="card-urbiko rounded-sm p-6">
            <div className="h-5 bg-[#1a1a1a] w-1/4 rounded-sm mb-6"></div>

            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex justify-between items-center border-b border-[#1e1e1e] pb-4">
                  <div className="h-4 bg-[#1a1a1a] w-1/4 rounded-sm"></div>
                  <div className="h-4 bg-[#1a1a1a] w-1/4 rounded-sm"></div>
                  <div className="h-4 bg-[#1a1a1a] w-1/6 rounded-sm"></div>
                  <div className="h-5 bg-[#1a1a1a] w-12 rounded-sm"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
