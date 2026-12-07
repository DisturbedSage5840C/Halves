import Link from 'next/link';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-1 flex-col px-5 py-6 sm:px-8">
      <nav
        className="mx-auto flex w-full max-w-5xl items-center justify-between"
        aria-label="Main navigation"
      >
        <span className="font-mono text-sm font-bold tracking-[0.22em]">
          HALVES
        </span>
        <span className="font-mono text-[0.65rem] tracking-[0.15em] text-[var(--muted)] uppercase">
          No app needed
        </span>
      </nav>

      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 py-14 text-center sm:py-20">
        <div
          className="relative mx-auto grid w-[min(72vw,18rem)] grid-cols-2 gap-2 rounded-sm bg-[var(--ink)] p-3 shadow-[8px_8px_0_var(--curtain)]"
          aria-hidden="true"
        >
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="aspect-square bg-[var(--paper)] opacity-90"
            />
          ))}
          <span className="col-span-2 pt-1 font-mono text-[0.55rem] tracking-[0.18em] text-[var(--paper)]">
            MADE APART · KEPT TOGETHER
          </span>
        </div>

        <div className="max-w-xl">
          <p className="mb-4 font-mono text-xs tracking-[0.2em] text-[var(--curtain)] uppercase">
            A long-distance photobooth
          </p>
          <h1 className="font-serif text-5xl leading-[0.94] tracking-tight text-balance sm:text-7xl">
            Two places. One little film strip.
          </h1>
          <p className="mx-auto mt-6 max-w-md text-base leading-7 text-pretty text-[var(--muted)] sm:text-lg">
            Take four photos. Send a link. When your person adds their four, the
            strip comes to life.
          </p>
        </div>

        <Link
          href="/b/new"
          className="min-h-12 rounded-full bg-[var(--ink)] px-7 py-3 text-sm font-bold text-[var(--paper)] shadow-[4px_4px_0_var(--curtain)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--curtain)]"
        >
          Make a strip
        </Link>
      </section>

      <footer className="mx-auto flex w-full max-w-5xl justify-between border-t border-[color:color-mix(in_srgb,var(--ink)_20%,transparent)] pt-4 font-mono text-[0.65rem] tracking-[0.08em] text-[var(--muted)] uppercase">
        <span>Four poses, shared later</span>
        <span>© Halves</span>
      </footer>
    </main>
  );
}
