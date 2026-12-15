import { Suspense } from 'react';
import { PermalinkView } from '@/components/PermalinkView';

interface PermalinkRouteProps {
  params: Promise<{ code: string }>;
}

async function PermalinkRoute({ params }: PermalinkRouteProps) {
  const { code } = await params;
  return <PermalinkView code={code} />;
}

export default function PermalinkPage({ params }: PermalinkRouteProps) {
  return (
    <Suspense fallback={null}>
      <PermalinkRoute params={params} />
    </Suspense>
  );
}
