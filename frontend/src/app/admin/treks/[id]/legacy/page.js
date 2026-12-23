import { redirect } from 'next/navigation';

/** The old "Advanced editor" now lives on the More details page. Keeps bookmarks and links working. */
export default async function LegacyTrekEditRedirect({ params }) {
  const { id } = await params;
  redirect(`/admin/treks/${id}/details`);
}
