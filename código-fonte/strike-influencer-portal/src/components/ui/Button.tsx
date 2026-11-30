import type { ComponentProps } from "react";
import { cx } from "./cx";

const buttonVariants = {
  primary: "bg-strike-black text-strike-white hover:bg-black",
  secondary: "bg-strike-yellow text-strike-black hover:brightness-95",
  ghost: "bg-transparent text-strike-black border border-strike-border hover:bg-white",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof buttonVariants }) {
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        buttonVariants[variant],
        className,
      )}
      {...props}
    />
  );
}
