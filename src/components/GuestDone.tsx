import Link from 'next/link';

interface GuestDoneProps {
  code: string;
  hostName: string | null;
}

export function GuestDone({ code, hostName }: GuestDoneProps) {
  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-10 text-[var(--ink)]">
      <section className="mx-auto max-w-md">
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
          YOUR HALF IS IN
        </p>
        <h1 className="mt-3 font-serif text-4xl">
          {hostName ? `${hostName} and you are done.` : 'You are done.'}
        </h1>
        <Link
          href={`/s/${code}`}
          className="mt-8 inline-block min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 text-sm font-bold text-[var(--paper)]"
        >
          See the full strip
        </Link>
      </section>
    </main>
  );
}
