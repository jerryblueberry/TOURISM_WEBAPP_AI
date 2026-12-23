import { NavbarSkeleton, HeroSkeleton } from '@/app/components/LoadingSkeleton';

export default function ContactLoading() {
  return (
    <>
      <NavbarSkeleton />
      <HeroSkeleton />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="h-10 bg-gray-200 rounded-lg w-1/2 animate-pulse"></div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 bg-gray-200 rounded-lg animate-pulse"></div>
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <div className="h-96 bg-gray-200 rounded-xl animate-pulse"></div>
          </div>
        </div>
      </div>
    </>
  );
}

