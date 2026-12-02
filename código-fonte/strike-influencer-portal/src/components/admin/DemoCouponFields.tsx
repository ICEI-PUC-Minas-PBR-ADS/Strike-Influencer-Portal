import { Input, Label, Select } from "@/components/ui";

/**
 * Campos do cupom digitado à mão: no modo demonstração (com a senha inicial,
 * porque não há e-mail para o link de acesso) e na aprovação com cupom da
 * Bestfy (sem senha: o influenciador recebe o link por e-mail).
 */
export function DemoCouponFields({
  defaultCode,
  comSenha = true,
  rotuloDoCodigo = "Código do cupom",
}: {
  defaultCode?: string;
  comSenha?: boolean;
  rotuloDoCodigo?: string;
}) {
  return (
    <>
      <Label htmlFor="couponCode">{rotuloDoCodigo}</Label>
      <Input
        id="couponCode"
        name="couponCode"
        required
        defaultValue={defaultCode ?? ""}
        placeholder="ex: MARIA10"
        className="mb-4 uppercase"
      />

      <div className="mb-4 flex gap-2">
        <div className="flex-1">
          <Label htmlFor="discountType">Tipo de desconto</Label>
          <Select id="discountType" name="discountType" defaultValue="percentage">
            <option value="percentage">Percentual (%)</option>
            <option value="fixed">Valor fixo (R$)</option>
          </Select>
        </div>
        <div className="!w-32">
          <Label htmlFor="discountValue">Valor</Label>
          <Input
            id="discountValue"
            name="discountValue"
            type="number"
            min="0.01"
            step="0.01"
            required
            defaultValue="10"
          />
        </div>
      </div>

      {comSenha && (
        <>
      <Label htmlFor="initialPassword">Senha inicial do influenciador</Label>
      <Input
        id="initialPassword"
        name="initialPassword"
        type="text"
        required
        minLength={8}
        className="mb-1"
      />
      <p className="mb-4 text-xs text-strike-muted">
        Mínimo de 8 caracteres. Passe ao influenciador junto com o e-mail: ele entra com os dois
        em /login e pode trocar a senha depois no painel.
      </p>
        </>
      )}
    </>
  );
}
