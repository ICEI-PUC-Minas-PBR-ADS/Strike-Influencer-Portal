import { Card } from "./Card";

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="flex-1 min-w-[160px]">
      <div className="text-xs font-medium uppercase tracking-wide text-strike-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-strike-muted">{hint}</div>}
    </Card>
  );
}
