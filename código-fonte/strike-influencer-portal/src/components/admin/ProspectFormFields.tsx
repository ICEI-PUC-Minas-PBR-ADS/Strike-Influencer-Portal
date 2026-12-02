import { Input, Label, Select, Textarea } from "@/components/ui";
import { CONTENT_NETWORK_LABELS, CONTENT_NETWORKS } from "@/lib/content/labels";
import { PROSPECT_STAGE_LABELS, PROSPECT_STAGES } from "@/lib/prospects/prospects";
import { BRAZIL_STATES } from "@/lib/shared/brazilStates";

export interface ProspectFormDefaults {
  name?: string;
  handle?: string;
  network?: string;
  followers?: number | null;
  engagementRate?: number | null;
  niche?: string | null;
  city?: string | null;
  state?: string | null;
  email?: string | null;
  phone?: string | null;
  source?: string | null;
  fitScore?: number | null;
  stage?: string;
  ownerId?: string | null;
  /** "AAAA-MM-DD" */
  nextContactAt?: string | null;
  note?: string | null;
}

/** Mensagens de erro do formulário de candidato, pelo `?error=` da URL. */
export const PROSPECT_FORM_ERRORS: Record<string, string> = {
  invalid: "Confira os campos: o perfil aceita letras, números, ponto, sublinhado e hífen; engajamento vai de 0 a 100.",
  duplicado: "Esse perfil já está na prospecção (mesma rede e mesmo @).",
};

/** Campos do candidato, usados nas telas de novo candidato e de edição. */
export function ProspectFormFields({
  defaults = {},
  owners,
}: {
  defaults?: ProspectFormDefaults;
  owners: Array<{ id: string; name: string }>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor="name">Nome</Label>
        <Input id="name" name="name" required maxLength={120} defaultValue={defaults.name ?? ""} />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div>
          <Label htmlFor="handle">Perfil (@ ou link)</Label>
          <Input
            id="handle"
            name="handle"
            required
            maxLength={200}
            placeholder="@usuario"
            defaultValue={defaults.handle ? `@${defaults.handle}` : ""}
          />
        </div>
        <div>
          <Label htmlFor="network">Rede</Label>
          <Select id="network" name="network" defaultValue={defaults.network ?? "INSTAGRAM"}>
            {CONTENT_NETWORKS.map((network) => (
              <option key={network} value={network}>
                {CONTENT_NETWORK_LABELS[network]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="followers">Seguidores</Label>
        <Input
          id="followers"
          name="followers"
          inputMode="numeric"
          placeholder="ex.: 45000"
          defaultValue={defaults.followers ?? ""}
        />
      </div>
      <div>
        <Label htmlFor="engagementRate">Engajamento (%)</Label>
        <Input
          id="engagementRate"
          name="engagementRate"
          inputMode="decimal"
          placeholder="ex.: 3,5"
          defaultValue={defaults.engagementRate != null ? String(defaults.engagementRate).replace(".", ",") : ""}
        />
        <p className="mt-1 text-xs text-strike-muted">Média de curtidas + comentários por post ÷ seguidores × 100.</p>
      </div>
      <div>
        <Label htmlFor="niche">Nicho</Label>
        <Input id="niche" name="niche" maxLength={60} placeholder="ex.: moda urbana" defaultValue={defaults.niche ?? ""} />
      </div>
      <div>
        <Label htmlFor="fitScore">Aderência à marca (1 a 5)</Label>
        <Select id="fitScore" name="fitScore" defaultValue={defaults.fitScore != null ? String(defaults.fitScore) : ""}>
          <option value="">Sem avaliação</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {"★".repeat(n)} ({n})
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div>
          <Label htmlFor="city">Cidade</Label>
          <Input id="city" name="city" maxLength={80} defaultValue={defaults.city ?? ""} />
        </div>
        <div>
          <Label htmlFor="state">UF</Label>
          <Select id="state" name="state" defaultValue={defaults.state ?? ""}>
            <option value="">—</option>
            {BRAZIL_STATES.map(([uf]) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="source">Como chegou</Label>
        <Input
          id="source"
          name="source"
          maxLength={80}
          placeholder="ex.: indicação, busca, evento"
          defaultValue={defaults.source ?? ""}
        />
      </div>
      <div>
        <Label htmlFor="email">E-mail profissional</Label>
        <Input id="email" name="email" type="email" maxLength={200} defaultValue={defaults.email ?? ""} />
      </div>
      <div>
        <Label htmlFor="phone">Telefone profissional</Label>
        <Input id="phone" name="phone" maxLength={30} defaultValue={defaults.phone ?? ""} />
      </div>
      <div>
        <Label htmlFor="stage">Etapa</Label>
        <Select id="stage" name="stage" defaultValue={defaults.stage ?? "IDENTIFIED"}>
          {PROSPECT_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {PROSPECT_STAGE_LABELS[stage]}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="ownerId">Responsável</Label>
        <Select id="ownerId" name="ownerId" defaultValue={defaults.ownerId ?? ""}>
          <option value="">Ninguém</option>
          {owners.map((owner) => (
            <option key={owner.id} value={owner.id}>
              {owner.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="nextContactAt">Próximo contato</Label>
        <Input id="nextContactAt" name="nextContactAt" type="date" defaultValue={defaults.nextContactAt ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="note">Observações</Label>
        <Textarea
          id="note"
          name="note"
          rows={3}
          maxLength={2000}
          placeholder="Histórico das conversas, condições combinadas, motivo do descarte..."
          defaultValue={defaults.note ?? ""}
        />
      </div>
      <p className="text-xs text-strike-muted sm:col-span-2">
        Guarde só dados públicos do perfil e contato profissional (LGPD). Candidato descartado pode ser excluído quando
        não houver mais motivo para mantê-lo.
      </p>
    </div>
  );
}
