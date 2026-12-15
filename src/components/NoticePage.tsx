import Link from 'next/link';

interface PageProps {
  children: React.ReactNode;
}

interface NoticeAction {
  href: string;
  label: string;
}

interface NoticePageProps {
  message: string;
  action?: NoticeAction;
  children?: React.ReactNode;
}

const START_YOUR_OWN: NoticeAction = {
  href: '/b/new',
  label: 'Start your own',
};

export function Page({ children }: PageProps) {
  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-10 text-[var(--ink)]">
      <section className="mx-auto max-w-md">{children}</section>
    </main>
  );
}

/** A calm one-message page with a single way forward. */
export function NoticePage({
  message,
  action = START_YOUR_OWN,
  children,
}: NoticePageProps) {
  return (
    <Page>
      <h1 className="font-serif text-3xl">{message}</h1>
      {children}
      <Link
        href={action.href}
        className="mt-8 inline-block min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 text-sm font-bold text-[var(--paper)]"
      >
        {action.label}
      </Link>
    </Page>
  );
}
