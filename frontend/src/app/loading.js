import { GenericPageSkeleton } from '@/app/components/LoadingSkeleton';

// Default loading UI for every public route that has no loading.js of its own.
export default function RootLoading() {
  return <GenericPageSkeleton />;
}
