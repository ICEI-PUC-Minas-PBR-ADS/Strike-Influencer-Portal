import { Skeleton, TableSkeleton } from "@/components/shared/Skeleton";

/** Carregamento das telas do painel do influenciador; a barra superior vem do layout. */
export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
      <Skeleton className="mb-2 h-7 w-56" />
      <Skeleton className="mb-8 h-4 w-40" />
      <TableSkeleton />
    </div>
  );
}
