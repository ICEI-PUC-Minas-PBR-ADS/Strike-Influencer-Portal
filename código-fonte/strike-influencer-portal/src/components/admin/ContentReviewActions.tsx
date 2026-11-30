import { Button } from "@/components/ui";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import type { ContentStatusValue } from "@/lib/content/labels";

/**
 * Botões "Marcar conferido / Desfazer" e "Excluir" de um conteúdo, usados na lista
 * de conferência e no detalhe do envio. `returnTo` diz para onde voltar depois.
 * Desfazer e Excluir pedem confirmação (FE-03); marcar conferido não é destrutivo.
 */
export function ContentReviewActions({
  postId,
  status,
  returnTo,
}: {
  postId: string;
  status: ContentStatusValue;
  returnTo: string;
}) {
  return (
    <div className="flex items-center gap-2">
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
