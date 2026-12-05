'use client';

import {
  MAX_DETAIL_LENGTH,
  useBoothStore,
  type DetailKey,
} from '@/booth/store';

interface DetailsFormProps {
  onSubmit: () => void;
}

const FIELDS: readonly {
  key: DetailKey;
  label: string;
  placeholder: string;
}[] = [
  { key: 'name', label: 'Your name', placeholder: 'Asha' },
  { key: 'city', label: 'Your city', placeholder: 'Pune' },
  {
    key: 'song',
    label: 'A song for this strip (just the title)',
    placeholder: 'Blue Hour',
  },
];

export function DetailsForm({ onSubmit }: DetailsFormProps) {
  const details = useBoothStore((state) => state.details);
  const setDetail = useBoothStore((state) => state.setDetail);

  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-8 text-[var(--ink)]">
      <form
        className="mx-auto max-w-md"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
          FOUR OF FOUR
        </p>
        <h1 className="mt-3 font-serif text-4xl">Sign your half.</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          All optional. These go on the bottom of the strip.
        </p>
        {FIELDS.map((field) => (
          <label key={field.key} className="mt-5 block text-sm">
            {field.label}
            <input
              className="mt-1 w-full rounded border border-[var(--ink)]/30 bg-transparent px-3 py-3 text-base"
              value={details[field.key]}
              maxLength={MAX_DETAIL_LENGTH}
              placeholder={field.placeholder}
              onChange={(event) => setDetail(field.key, event.target.value)}
            />
          </label>
        ))}
        <button
          type="submit"
          className="mt-8 w-full rounded-full bg-[var(--ink)] px-5 py-4 text-sm font-bold text-[var(--paper)]"
        >
          Develop my strip
        </button>
      </form>
    </main>
  );
}
