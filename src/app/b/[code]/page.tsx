import { Suspense } from 'react';
import { GuestEntry } from '@/components/GuestEntry';

interface GuestPageProps {
  params: Promise<{ code: string }>;
}

async function GuestRoute({ params }: GuestPageProps) {
  const { code } = await params;
  return <GuestEntry code={code} />;
}

export default function GuestPage({ params }: GuestPageProps) {
  return (
    <Suspense fallback={null}>
      <GuestRoute params={params} />
    </Suspense>
  );
}
