"use client";

// Navbar Skeleton - Matches CompactAppealingNavbar
export function NavbarSkeleton() {
  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          {/* Logo Skeleton */}
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-200 rounded-lg animate-pulse"></div>
            <div className="space-y-2">
              <div className="h-6 w-24 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-3 w-32 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>

          {/* Desktop Menu Skeleton */}
          <div className="hidden lg:flex items-center space-x-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-5 w-20 bg-gray-200 rounded animate-pulse"></div>
            ))}
          </div>

          {/* Mobile Menu Button Skeleton */}
          <div className="lg:hidden w-10 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
        </div>
      </div>
    </nav>
  );
}

// Reusable skeleton components
export function SkeletonCard({ className = "" }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-pulse ${className}`}>
      <div className="h-48 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200"></div>
      <div className="p-6 space-y-4">
        <div className="h-6 bg-gray-200 rounded w-3/4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        <div className="h-4 bg-gray-200 rounded w-full"></div>
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <section className="relative min-h-[600px] md:min-h-[700px] flex items-center overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-gray-300 via-gray-200 to-gray-300 animate-pulse">
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/50 to-transparent"></div>
      </div>
      <div className="relative z-10 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center space-y-6">
            {/* Title Skeleton */}
            <div className="space-y-3">
              <div className="h-12 md:h-16 bg-white/30 backdrop-blur-sm rounded-lg w-3/4 mx-auto animate-pulse"></div>
              <div className="h-8 bg-white/20 backdrop-blur-sm rounded-lg w-1/2 mx-auto animate-pulse"></div>
            </div>
            
            {/* Description Skeleton */}
            <div className="space-y-2 max-w-2xl mx-auto">
              <div className="h-4 bg-white/20 backdrop-blur-sm rounded w-full animate-pulse"></div>
              <div className="h-4 bg-white/20 backdrop-blur-sm rounded w-5/6 mx-auto animate-pulse"></div>
            </div>
            
            {/* Stats Cards Skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mt-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 animate-pulse"></div>
              ))}
            </div>
            
            {/* CTA Buttons Skeleton */}
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <div className="h-12 w-40 bg-white/20 backdrop-blur-sm rounded-lg animate-pulse"></div>
              <div className="h-12 w-40 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20 animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CountryPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      <HeroSkeleton />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Overview Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
              <div className="h-7 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                <div className="h-4 bg-gray-200 rounded w-4/6"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
              </div>
            </div>
            
            {/* Info Cards Grid */}
            <div className="grid md:grid-cols-2 gap-8">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-24 bg-gradient-to-br from-gray-200 to-gray-100 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Regions/Treks Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-16">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </>
  );
}

export function RegionPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      <HeroSkeleton />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Content Sections */}
        <div className="grid md:grid-cols-2 gap-8 mb-16">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 animate-pulse">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gray-200 rounded-2xl"></div>
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
              </div>
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                <div className="h-4 bg-gray-200 rounded w-4/6"></div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Treks Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </>
  );
}

export function TrekPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      <section className="relative min-h-[600px] flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-300 via-gray-200 to-gray-300 animate-pulse">
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent"></div>
        </div>
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Breadcrumb */}
              <div className="flex items-center gap-2 mb-4">
                <div className="h-4 bg-white/20 rounded w-16 animate-pulse"></div>
                <div className="h-4 bg-white/20 rounded w-20 animate-pulse"></div>
                <div className="h-4 bg-white/20 rounded w-24 animate-pulse"></div>
              </div>
              
              {/* Title */}
              <div className="h-12 md:h-16 bg-white/30 backdrop-blur-sm rounded-lg w-3/4 animate-pulse"></div>
              
              {/* Description */}
              <div className="space-y-2">
                <div className="h-4 bg-white/20 backdrop-blur-sm rounded w-full animate-pulse"></div>
                <div className="h-4 bg-white/20 backdrop-blur-sm rounded w-5/6 animate-pulse"></div>
              </div>
              
              {/* Badges */}
              <div className="flex flex-wrap gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 bg-white/20 backdrop-blur-sm rounded-full w-24 animate-pulse"></div>
                ))}
              </div>
              
              {/* CTA Buttons */}
              <div className="flex gap-4 mt-6">
                <div className="h-12 bg-white/30 backdrop-blur-sm rounded-lg w-40 animate-pulse"></div>
                <div className="h-12 bg-white/20 backdrop-blur-sm rounded-lg border border-white/30 w-40 animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-7 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-4 bg-gray-200 rounded w-4/6"></div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-32 bg-gradient-to-br from-gray-200 to-gray-100 rounded-lg"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mt-4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// Tour/Activity Page Skeleton
export function TourPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      <section className="relative min-h-[600px] flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-300 via-gray-200 to-gray-300 animate-pulse">
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent"></div>
        </div>
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="h-12 md:h-16 bg-white/30 backdrop-blur-sm rounded-lg w-3/4 animate-pulse"></div>
              <div className="h-6 bg-white/20 backdrop-blur-sm rounded-lg w-1/2 animate-pulse"></div>
              <div className="flex gap-4">
                <div className="h-12 bg-white/20 backdrop-blur-sm rounded-lg w-32 animate-pulse"></div>
                <div className="h-12 bg-white/20 backdrop-blur-sm rounded-lg w-32 animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-32 bg-gradient-to-br from-gray-200 to-gray-100 rounded-lg"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// Travel Info Page Skeleton
export function TravelStylePageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      <HeroSkeleton />
      
      {/* Features Section Skeleton */}
      <section className="py-16 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-12 w-32 bg-gray-200 rounded-full animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>

      {/* Filters Section Skeleton */}
      <section className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-10 w-24 bg-gray-200 rounded-lg animate-pulse"></div>
            <div className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse"></div>
            <div className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse"></div>
            <div className="ml-auto h-10 w-40 bg-gray-200 rounded-lg animate-pulse"></div>
          </div>
        </div>
      </section>

      {/* Content Grid Skeleton */}
      <section className="py-12 sm:py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="h-8 w-48 bg-gray-200 rounded-lg animate-pulse mb-4"></div>
            <div className="h-4 w-64 bg-gray-200 rounded-lg animate-pulse"></div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Related Styles Skeleton */}
      <section className="py-16 sm:py-20 md:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="h-10 w-64 bg-gray-200 rounded-lg animate-pulse mx-auto mb-4"></div>
            <div className="h-4 w-96 bg-gray-200 rounded-lg animate-pulse mx-auto"></div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function TravelInfoPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      <section className="relative min-h-[400px] md:min-h-[500px] flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-300 via-indigo-300 to-purple-300 animate-pulse">
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent"></div>
        </div>
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-3xl space-y-6">
              <div className="h-10 bg-white/30 backdrop-blur-sm rounded-lg w-32 animate-pulse"></div>
              <div className="h-12 md:h-16 bg-white/30 backdrop-blur-sm rounded-lg w-3/4 animate-pulse"></div>
              <div className="h-6 bg-white/20 backdrop-blur-sm rounded-lg w-1/2 animate-pulse"></div>
              <div className="flex gap-4">
                <div className="h-8 bg-white/20 backdrop-blur-sm rounded-lg w-24 animate-pulse"></div>
                <div className="h-8 bg-white/20 backdrop-blur-sm rounded-lg w-24 animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-4 bg-gray-200 rounded w-4/6"></div>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// Full page loading spinner
export function PageLoadingSpinner() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-4">
          <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="text-gray-600 font-medium">Loading...</p>
      </div>
    </div>
  );
}

// Regions Page Skeleton
export function RegionsPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      {/* Hero Section Skeleton */}
      <section 
        className="relative py-16 sm:py-20 md:py-24 lg:py-28 overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 50%, #ffffff 100%)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Badge Skeleton */}
            <div className="h-10 w-48 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-full mx-auto animate-pulse"></div>
            
            {/* Heading Skeleton */}
            <div className="space-y-3">
              <div className="h-12 md:h-16 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-lg w-3/4 mx-auto animate-pulse"></div>
              <div className="h-1 w-24 bg-gradient-to-r from-gray-200 to-gray-100 rounded-full mx-auto animate-pulse"></div>
            </div>
            
            {/* Description Skeleton */}
            <div className="space-y-2 max-w-2xl mx-auto">
              <div className="h-6 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded w-full animate-pulse"></div>
              <div className="h-6 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded w-5/6 mx-auto animate-pulse"></div>
            </div>
            
            {/* Stats Skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto mt-8">
              {[1, 2, 3, 4].map((i) => (
                <div 
                  key={i}
                  className="px-4 sm:px-6 py-4 sm:py-6 rounded-xl border border-gray-200 animate-pulse"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)'
                  }}
                >
                  <div className="h-8 bg-gray-200 rounded w-16 mx-auto mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-20 mx-auto"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Filters Skeleton */}
      <section className="sticky top-0 z-40 py-4 border-b backdrop-blur-sm bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse"></div>
            <div className="flex flex-wrap items-center gap-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse"></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Regions Grid Skeleton */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl overflow-hidden border border-gray-200 animate-pulse"
                style={{
                  background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)'
                }}
              >
                <div className="h-48 sm:h-56 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200"></div>
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                  <div className="flex gap-3">
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  </div>
                  <div className="h-10 bg-gray-200 rounded w-32"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

// Treks Page Skeleton
export function TreksPageSkeleton() {
  return (
    <>
      <NavbarSkeleton />
      {/* Hero Section Skeleton */}
      <section 
        className="relative py-16 sm:py-20 md:py-24 lg:py-28 overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 50%, #ffffff 100%)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Badge Skeleton */}
            <div className="h-10 w-48 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-full mx-auto animate-pulse"></div>
            
            {/* Heading Skeleton */}
            <div className="space-y-3">
              <div className="h-12 md:h-16 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-lg w-3/4 mx-auto animate-pulse"></div>
              <div className="h-1 w-24 bg-gradient-to-r from-gray-200 to-gray-100 rounded-full mx-auto animate-pulse"></div>
            </div>
            
            {/* Description Skeleton */}
            <div className="space-y-2 max-w-2xl mx-auto">
              <div className="h-6 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded w-full animate-pulse"></div>
              <div className="h-6 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded w-5/6 mx-auto animate-pulse"></div>
            </div>
            
            {/* Stats Skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto mt-8">
              {[1, 2, 3, 4].map((i) => (
                <div 
                  key={i}
                  className="px-4 sm:px-6 py-4 sm:py-6 rounded-xl border border-gray-200 animate-pulse"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.8) 100%)'
                  }}
                >
                  <div className="h-8 bg-gray-200 rounded w-16 mx-auto mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-20 mx-auto"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Filters Skeleton */}
      <section className="sticky top-0 z-40 py-4 border-b backdrop-blur-sm bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse"></div>
            <div className="flex flex-wrap items-center gap-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse"></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Treks Grid Skeleton */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl overflow-hidden border border-gray-200 animate-pulse"
                style={{
                  background: 'linear-gradient(135deg, #ffffff 0%, rgba(255, 250, 245, 0.6) 100%)'
                }}
              >
                <div className="h-48 sm:h-56 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200"></div>
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                  <div className="flex gap-3">
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  </div>
                  <div className="h-10 bg-gray-200 rounded w-32"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

// Inline loading spinner
export function LoadingSpinner({ size = "md", className = "" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-8 h-8",
    lg: "w-12 h-12",
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`${sizeClasses[size]} relative`}>
        <div className="absolute inset-0 border-2 border-gray-200 rounded-full"></div>
        <div className="absolute inset-0 border-2 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
      </div>
    </div>
  );
}

// Generic public page skeleton — default for any route without its own loading.js
export function GenericPageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <NavbarSkeleton />
      <section className="bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-pulse">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-4">
          <div className="h-9 w-2/3 max-w-md bg-gray-300/70 rounded" />
          <div className="h-4 w-1/2 max-w-sm bg-gray-300/60 rounded" />
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </section>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
