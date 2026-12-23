"use client";

import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from '@/hooks/useTranslation';

const FilterButton = ({ label, value, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-all duration-300 ${
      isActive 
        ? 'text-white shadow-md' 
        : 'text-gray-700 hover:shadow-sm'
    }`}
    style={isActive ? {
      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
    } : {
      background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)',
      border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
    }}
  >
    {label}
  </button>
);

export default function TourFilters({ countrySlug, regions = [] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();

  const handleFilterChange = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    // Reset to page 1 when filters change
    params.delete('page');
    router.push(`/${countrySlug}/tours?${params.toString()}`);
  };

  const handleSortChange = (sortValue) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', sortValue);
    router.push(`/${countrySlug}/tours?${params.toString()}`);
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <span 
          className="text-xs md:text-sm font-semibold"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
        >
          {t('common.filter')}:
        </span>
        <FilterButton
          label={t('tour.filters.allTours')}
          value="all"
          isActive={!searchParams.get('featured') && !searchParams.get('popular')}
          onClick={() => {
            const params = new URLSearchParams(searchParams);
            params.delete('featured');
            params.delete('popular');
            params.delete('page');
            router.push(`/${countrySlug}/tours?${params.toString()}`);
          }}
        />
        <FilterButton
          label={t('common.featured')}
          value="featured"
          isActive={searchParams.get('featured') === 'true'}
          onClick={() => handleFilterChange('featured', 'true')}
        />
        <FilterButton
          label={t('common.popular')}
          value="popular"
          isActive={searchParams.get('popular') === 'true'}
          onClick={() => handleFilterChange('popular', 'true')}
        />
        
        {/* Region Filter */}
        {regions.length > 0 && (
          <select 
            value={searchParams.get('region') || ''}
            onChange={(e) => handleFilterChange('region', e.target.value)}
            className="px-2 md:px-3 py-2 rounded-lg text-xs md:text-sm font-medium focus:ring-2 focus:outline-none transition-all"
            style={{
              background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)',
              border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
              color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
            }}
          >
            <option value="">{t('tour.filters.allRegions')}</option>
            {regions.map(region => (
              <option key={region.id || region._id} value={region.slug}>
                {region.name}
              </option>
            ))}
          </select>
        )}
        
        {/* Tour Type Filter */}
        <select 
          value={searchParams.get('type') || ''}
          onChange={(e) => handleFilterChange('type', e.target.value)}
          className="px-2 md:px-3 py-2 rounded-lg text-xs md:text-sm font-medium focus:ring-2 focus:outline-none transition-all"
          style={{
            background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)',
            border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
            color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
          }}
        >
          <option value="">{t('tour.filters.allTypes')}</option>
          <option value="trek">{t('tour.types.trek')}</option>
          <option value="helicopter">{t('tour.types.helicopter')}</option>
          <option value="honeymoon">{t('tour.types.honeymoon')}</option>
          <option value="lodge">{t('tour.types.lodge')}</option>
          <option value="package">{t('tour.types.package')}</option>
          <option value="tour">{t('tour.types.tour')}</option>
          <option value="safari">{t('tour.types.safari')}</option>
          <option value="expedition">{t('tour.types.expedition')}</option>
          <option value="other">{t('tour.types.other')}</option>
        </select>
        
        {/* Difficulty Filter */}
        <select 
          value={searchParams.get('difficulty') || ''}
          onChange={(e) => handleFilterChange('difficulty', e.target.value)}
          className="px-2 md:px-3 py-2 rounded-lg text-xs md:text-sm font-medium focus:ring-2 focus:outline-none transition-all"
          style={{
            background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)',
            border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
            color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
          }}
        >
          <option value="">{t('tour.filters.allDifficulties')}</option>
          <option value="Easy">{t('common.difficulty.easy')}</option>
          <option value="Moderate">{t('common.difficulty.moderate')}</option>
          <option value="Challenging">{t('common.difficulty.challenging')}</option>
          <option value="Strenuous">{t('common.difficulty.strenuous')}</option>
          <option value="Extreme">{t('common.difficulty.extreme')}</option>
        </select>
      </div>
      
      {/* Sorting */}
      <div className="flex items-center gap-2 md:gap-3">
        <span 
          className="text-xs md:text-sm font-semibold"
          style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
        >
          {t('common.sortBy')}:
        </span>
        <select 
          value={searchParams.get('sort') || 'featured'}
          onChange={(e) => handleSortChange(e.target.value)}
          className="px-2 md:px-3 py-2 rounded-lg text-xs md:text-sm font-medium focus:ring-2 focus:outline-none transition-all"
          style={{
            background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)',
            border: '1px solid rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)',
            color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
          }}
        >
          <option value="featured">{t('common.sort.featured')}</option>
          <option value="name">{t('common.sort.name')}</option>
          <option value="duration">{t('common.sort.duration')}</option>
        </select>
      </div>
    </div>
  );
}
