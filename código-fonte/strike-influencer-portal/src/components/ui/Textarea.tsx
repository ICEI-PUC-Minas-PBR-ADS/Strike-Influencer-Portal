import type { TextareaHTMLAttributes } from "react";
import { cx } from "./cx";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        "w-full rounded-md border border-strike-border bg-strike-white px-3 py-2 text-sm outline-none focus:border-strike-black",
        className,
      )}
      {...props}
    />
  );
}
