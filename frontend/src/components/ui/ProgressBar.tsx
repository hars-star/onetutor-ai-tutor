export function ProgressBar({
  value,
  colorClass = 'from-blue-600 to-purple-600',
  heightClass = 'h-2.5',
}: {
  value: number;
  colorClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${heightClass}`}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
