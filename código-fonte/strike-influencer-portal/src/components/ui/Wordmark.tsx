import Image from "next/image";
import { cx } from "./cx";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Image
      src="/strike-logo-black.png"
      alt="Strike Co."
      width={602}
      height={182}
      className={cx("mx-auto h-6 w-auto", className)}
      priority
    />
  );
}
