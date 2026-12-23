'use client';

import { PageHeader } from '@/components/admin/ui';
import GearForm from '../GearForm';

export default function NewGearPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New gear item" description="Add kit travelers can request to rent." />
      <GearForm />
    </div>
  );
}
