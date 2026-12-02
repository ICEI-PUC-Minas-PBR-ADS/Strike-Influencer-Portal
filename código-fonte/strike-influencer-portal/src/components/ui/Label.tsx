import type { LabelHTMLAttributes } from "react";
import { cx } from "./cx";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cx("mb-1.5 block text-xs font-bold uppercase tracking-[0.1em] text-strike-black", className)}
      {...props}
    />
  );
}
