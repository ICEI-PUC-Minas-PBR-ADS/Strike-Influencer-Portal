import Link from "next/link";
import { Button } from "@/components/ui";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import type { ContentStatusValue } from "@/lib/content/labels";

/**
 * Botões "Editar", "Marcar conferido / Desfazer" e "Excluir" de um conteúdo, usados
 * na lista de conferência e no detalhe do envio. `returnTo` diz para onde voltar depois.
 * Desfazer e Excluir pedem confirmação (FE-03); marcar conferido não é destrutivo.
 * Só conteúdo conferido conta na pontuação das Análises. Quem é só leitura não vê
 * as ações (as rotas também recusam), como no resto do admin.
 */
export function ContentReviewActions({
  postId,
  status,
  returnTo,
  podeEditar,
}: {
  postId: string;
  status: ContentStatusValue;
  returnTo: string;
  podeEditar: boolean;
}) {
  if (!podeEditar) return <span className="text-xs text-strike-muted">Somente leitura</span>;
  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/admin/content/${postId}/edit?returnTo=${encodeURIComponent(returnTo)}`}
        className="whitespace-nowrap rounded-md border border-strike-border px-2 py-1 text-xs font-semibold hover:bg-white"
      >
        Editar
      </Link>
      {status === "REVIEWED" ? (
        <ConfirmButton
          action={`/api/admin/content/${postId}/review`}
          confirmText="Desfazer a conferência deste conteúdo?"
          fields={{ returnTo }}
          className="whitespace-nowrap px-2 py-1 text-xs"
        >
          Desfazer
        </ConfirmButton>
      ) : (
        <form method="POST" action={`/api/admin/content/${postId}/review`}>
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" variant="secondary" className="whitespace-nowrap px-2 py-1 text-xs">
            Marcar conferido
          </Button>
        </form>
      )}
      <ConfirmButton
        action={`/api/admin/content/${postId}/delete`}
        confirmText="Excluir este conteúdo?"
        fields={{ returnTo }}
        className="whitespace-nowrap px-2 py-1 text-xs"
      >
        Excluir
      </ConfirmButton>
    </div>
  );
}
