type CountdownProps = { count: number | null };

export function Countdown({ count }: CountdownProps) {
  if (count === null) return null;
  return (
    <span
      className="pointer-events-none absolute inset-0 grid place-items-center bg-white/15 text-8xl font-bold text-white"
      aria-live="assertive"
    >
      {count}
    </span>
  );
}
