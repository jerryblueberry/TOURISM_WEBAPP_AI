import { MetadataRoute } from 'next';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';
import Tour from '@/models/Tour';
import { apiGet, listFromResponse } from '@/lib/apiClient';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yatrahimalaya.com';

// Built on request: images are built without a database, so a pre-built copy would miss pages after each release
export const dynamic = 'force-dynamic';

export default async function sitemap() {
  try {
    await connectDB();

    // Static pages
    const staticPages = [
      {
        url: SITE_URL,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1,
      },
      {
        url: `${SITE_URL}/treks`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${SITE_URL}/regions`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${SITE_URL}/tours`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
      },
      {
        url: `${SITE_URL}/gallery`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${SITE_URL}/travel-styles`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${SITE_URL}/blog`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      },
      {
        url: `${SITE_URL}/travel-info`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      },
      {
        url: `${SITE_URL}/contact`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${SITE_URL}/about/team`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${SITE_URL}/about/legal`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${SITE_URL}/about/terms`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${SITE_URL}/about/safety`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
    ];

    // Dynamic pages - Countries
    let countryPages = [];
    try {
      const countries = await Country.find({ visible: true, status: 'active' })
        .select('slug updatedAt')
        .lean();
      
      countryPages = countries.map(country => ({
        url: `${SITE_URL}/${country.slug}`,
        lastModified: country.updatedAt || new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
      }));
    } catch (error) {
      console.error('Error fetching countries for sitemap:', error);
    }

    // Dynamic pages - Regions
    let regionPages = [];
    try {
      const regions = await Region.find({ visible: true, status: 'active' })
        .select('slug country updatedAt')
        .lean();
      
      regionPages = regions.map(region => ({
        url: `${SITE_URL}/${region.country}/${region.slug}`,
        lastModified: region.updatedAt || new Date(),
        changeFrequency: 'weekly',
        priority: 0.85,
      }));
    } catch (error) {
      console.error('Error fetching regions for sitemap:', error);
    }

    // Dynamic pages - Treks
    let trekPages = [];
    try {
      const treks = await Trek.find({ visible: true, status: 'active' })
        .select('slug country region updatedAt')
        .lean();
      
      trekPages = treks.map(trek => ({
        url: `${SITE_URL}/${trek.country}/${trek.region}/${trek.slug}`,
        lastModified: trek.updatedAt || new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
      }));
    } catch (error) {
      console.error('Error fetching treks for sitemap:', error);
    }

    // Dynamic pages - Tours
    let tourPages = [];
    try {
      const tours = await Tour.find({ 'settings.visible': true, 'settings.status': 'active' })
        .select('slug updatedAt')
        .lean();
      
      tourPages = tours.map(tour => ({
        url: `${SITE_URL}/tours/${tour.slug}`,
        lastModified: tour.updatedAt || new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      }));
    } catch (error) {
      console.error('Error fetching tours for sitemap:', error);
    }

    // Dynamic pages - Blog posts (from the API; a failure here must not drop the rest of the sitemap)
    let blogPages = [];
    try {
      const posts = listFromResponse(await apiGet('/blog', { limit: 100, view: 'card' }));
      blogPages = posts
        .filter((post) => post.slug && post.visible !== false && !(post.seo?.noindex || post.meta?.noindex))
        .map((post) => ({
          url: `${SITE_URL}/blog/${post.slug}`,
          lastModified: post.updatedAt || post.publishedAt || new Date(),
          changeFrequency: 'monthly',
          priority: 0.7,
        }));
    } catch (error) {
      console.error('Error fetching blog posts for sitemap:', error);
    }

    return [
      ...staticPages,
      ...blogPages,
      ...countryPages,
      ...regionPages,
      ...trekPages,
      ...tourPages,
    ];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    // Return at least static pages if database fails
    return [
      {
        url: SITE_URL,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1,
      },
    ];
  }
}

