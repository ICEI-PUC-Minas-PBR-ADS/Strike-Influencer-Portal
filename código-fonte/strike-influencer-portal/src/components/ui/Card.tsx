import type { ReactNode } from "react";
import { cx } from "./cx";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx("rounded-[10px] border border-strike-border bg-strike-white p-5", className)}>
      {children}
    </div>
  );
}
