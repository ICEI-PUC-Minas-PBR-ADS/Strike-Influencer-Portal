import type { InputHTMLAttributes } from "react";
import { cx } from "./cx";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "w-full min-h-12 rounded-md border-[1.5px] border-[#cfcec8] bg-strike-white px-3.5 py-2.5 text-base outline-none focus:border-strike-black",
        className,
      )}
      {...props}
    />
  );
}
