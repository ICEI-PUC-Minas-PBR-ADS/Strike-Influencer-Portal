import { TopBar } from "@/components/layout/TopBar";
import { Skeleton, TableSkeleton } from "@/components/shared/Skeleton";

/** Carregamento das telas do admin. A barra ainda vive dentro de cada página,
 * então o esqueleto repete a barra (logo, sem itens) para não piscar em branco.
 * Também cobre /admin/login, que está sob /admin e não tem navegação mesmo. */
export default function AdminLoading() {
  return (
    <>
      <TopBar label="Admin" />
      <div className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <Skeleton className="mb-6 h-7 w-64" />
        <TableSkeleton rows={8} cols={5} />
      </div>
    </>
  );
}
