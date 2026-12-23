"use client";

import { useRouter, useSearchParams } from 'next/navigation';
import { Filter } from 'lucide-react';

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

export default function RegionFilters({ countrySlug }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleFilterChange = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/${countrySlug}/regions?${params.toString()}`);
  };

  const handleSortChange = (sortValue) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', sortValue);
    router.push(`/${countrySlug}/regions?${params.toString()}`);
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-gray-700">Filter:</span>
        <FilterButton
          label="All Regions"
          value="all"
          isActive={!searchParams.get('featured')}
          onClick={() => handleFilterChange('featured', null)}
        />
        <FilterButton
          label="Featured Only"
          value="featured"
          isActive={searchParams.get('featured') === 'true'}
          onClick={() => handleFilterChange('featured', 'true')}
        />
      </div>
      
      {/* Sorting */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-700">Sort by:</span>
        <select 
          value={searchParams.get('sort') || 'name'}
          onChange={(e) => handleSortChange(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="name">Name (A-Z)</option>
          <option value="treks">Number of Treks</option>
          <option value="altitude">Max Altitude</option>
          <option value="popularity">Popularity</option>
        </select>
      </div>
    </div>
  );
}
