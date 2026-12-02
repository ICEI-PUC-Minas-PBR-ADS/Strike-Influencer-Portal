import type { ComponentProps } from "react";
import { cx } from "./cx";

const buttonVariants = {
  primary: "bg-strike-black text-strike-white hover:bg-black",
  secondary: "bg-strike-yellow text-strike-night hover:brightness-95",
  ghost: "bg-transparent text-strike-black border-2 border-strike-black hover:bg-strike-black hover:text-strike-white",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof buttonVariants }) {
  return (
    <button
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold uppercase tracking-wide transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        buttonVariants[variant],
        className,
      )}
      {...props}
    />
  );
}
