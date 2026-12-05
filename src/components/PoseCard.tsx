type PoseCardProps = { pose: string; position: number };

export function PoseCard({ pose, position }: PoseCardProps) {
  return (
    <p className="max-w-xs text-center font-serif text-3xl leading-tight">
      {position + 1}. {pose}
    </p>
  );
}
