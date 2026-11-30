import type { LabelHTMLAttributes } from "react";
import { cx } from "./cx";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cx("mb-1 block text-xs font-medium uppercase tracking-wide text-strike-muted", className)}
      {...props}
    />
  );
}
