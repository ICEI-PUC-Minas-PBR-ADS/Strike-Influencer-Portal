import type { SelectHTMLAttributes } from "react";
import { cx } from "./cx";

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        "w-full rounded-md border border-strike-border bg-strike-white px-3 py-2 text-sm outline-none focus:border-strike-black",
        className,
      )}
      {...props}
    />
  );
}
