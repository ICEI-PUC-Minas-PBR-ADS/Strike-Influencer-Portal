import type { ReactNode } from "react";
import { Suspense } from "react";
import { DemoBanner } from "@/components/layout/DemoBanner";
import { Toast } from "@/components/shared/Toast";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DemoBanner />
      {children}
      <Suspense fallback={null}>
        <Toast />
      </Suspense>
    </>
  );
}
