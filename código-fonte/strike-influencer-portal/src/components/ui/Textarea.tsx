import type { TextareaHTMLAttributes } from "react";
import { cx } from "./cx";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        "w-full rounded-md border-[1.5px] border-[#cfcec8] bg-strike-white px-3.5 py-2.5 text-base outline-none focus:border-strike-black",
        className,
      )}
      {...props}
    />
  );
}
