import { NextResponse } from 'next/server';
import { apiGet, itemFromResponse } from '@/lib/apiClient';
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { sectionData } from '@/lib/countrySections';

// One country page section as JSON. Not under /api: that path belongs to the backend.
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { slug, section } = await params;
  const language = request.nextUrl.searchParams.get('lang') === 'fr' ? 'fr' : 'en';
  let country = null;
  try {
    country = itemFromResponse(await apiGet(`/countries/${encodeURIComponent(slug)}`));
  } catch (error) {
    if (error?.status !== 404) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  }
  const data = country && sectionData(getTranslatedCountry(country, language), section);
  return data ? NextResponse.json(data) : NextResponse.json({ error: 'Not found' }, { status: 404 });
}
