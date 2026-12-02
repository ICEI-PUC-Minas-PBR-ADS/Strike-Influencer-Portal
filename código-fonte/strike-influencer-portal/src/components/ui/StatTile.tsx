import { Card } from "./Card";

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="flex-1 min-w-[160px]">
      <div className="text-xs font-bold uppercase tracking-[0.12em] text-strike-muted">{label}</div>
      <div className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-strike-muted">{hint}</div>}
    </Card>
  );
}
