"use client";

import { useRouter, useSearchParams } from 'next/navigation';

const FilterButton = ({ label, value, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive 
        ? 'bg-blue-600 text-white' 
        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
    }`}
  >
    {label}
  </button>
);

export default function TrekFilters({ countrySlug, regions = [] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleFilterChange = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/${countrySlug}/treks?${params.toString()}`);
  };

  const handleSortChange = (sortValue) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', sortValue);
    router.push(`/${countrySlug}/treks?${params.toString()}`);
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-gray-700">Filter:</span>
        <FilterButton
          label="All Treks"
          value="all"
          isActive={!searchParams.get('featured') && !searchParams.get('popular')}
          onClick={() => {
            const params = new URLSearchParams(searchParams);
            params.delete('featured');
            params.delete('popular');
            router.push(`/${countrySlug}/treks?${params.toString()}`);
          }}
        />
        <FilterButton
          label="Featured"
          value="featured"
          isActive={searchParams.get('featured') === 'true'}
          onClick={() => handleFilterChange('featured', 'true')}
        />
        <FilterButton
          label="Popular"
          value="popular"
          isActive={searchParams.get('popular') === 'true'}
          onClick={() => handleFilterChange('popular', 'true')}
        />
        
        {/* Region Filter */}
        {regions.length > 0 && (
          <select 
            value={searchParams.get('region') || ''}
            onChange={(e) => handleFilterChange('region', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Regions</option>
            {regions.map(region => (
              <option key={region.id || region._id} value={region.slug}>
                {region.name}
              </option>
            ))}
          </select>
        )}
        
        {/* Difficulty Filter */}
        <select 
          value={searchParams.get('difficulty') || ''}
          onChange={(e) => handleFilterChange('difficulty', e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Moderate">Moderate</option>
          <option value="Hard">Hard</option>
          <option value="Expert">Expert</option>
        </select>
      </div>
      
      {/* Sorting */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-700">Sort by:</span>
        <select 
          value={searchParams.get('sort') || 'featured'}
          onChange={(e) => handleSortChange(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="featured">Featured First</option>
          <option value="name">Name (A-Z)</option>
          <option value="duration">Duration</option>
          <option value="difficulty">Difficulty</option>
          <option value="altitude">Max Altitude</option>
        </select>
      </div>
    </div>
  );
}
