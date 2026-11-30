import type { Metadata } from "next";
import Link from "next/link";
import { Card, Wordmark } from "@/components/ui";
import { VERSAO_POLITICA_PRIVACIDADE } from "@/lib/shared/privacidade";

export const metadata: Metadata = {
  title: "Política de privacidade — Strike Influencer Portal",
};

/**
 * TEXTO-BASE — REVISAR COM JURÍDICO antes de valer para inscrições reais.
 * Trechos entre [colchetes] precisam ser preenchidos pela Strike. Ao mudar o
 * texto, trocar VERSAO_POLITICA_PRIVACIDADE em src/lib/shared/privacidade.ts.
 */
export default function PrivacidadePage() {
  return (
    <div className="flex flex-1 justify-center px-4 py-10">
      <div id="main-content" className="w-full max-w-2xl">
        <div className="mb-6 text-center">
          <Wordmark />
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-strike-muted">
            Política de privacidade
          </p>
        </div>

        <p
          role="note"
          className="mb-4 rounded-md border-2 border-strike-danger bg-strike-white px-4 py-3 text-sm font-semibold text-strike-danger"
        >
          REVISAR COM JURÍDICO — texto-base provisório, ainda não aprovado. Trechos entre colchetes
          precisam ser preenchidos pela Strike.
        </p>

        <Card>
          <article className="space-y-4 text-sm leading-relaxed">
            <p className="text-xs text-strike-muted">Versão {VERSAO_POLITICA_PRIVACIDADE}</p>

            <section>
              <h2 className="mb-1 font-bold">1. Quem cuida dos seus dados</h2>
              <p>
                A [razão social da Strike], CNPJ [número], é a controladora dos dados pessoais
                tratados neste portal. Contato do encarregado de dados (DPO): [e-mail].
              </p>
            </section>

            <section>
              <h2 className="mb-1 font-bold">2. Quais dados coletamos</h2>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Na inscrição: nome, e-mail, telefone, CPF, tamanho de camiseta, endereço completo
                  e o cupom desejado.
                </li>
                <li>
                  Se a inscrição for aprovada: vendas feitas com o seu cupom (valor e status dos
                  pedidos, sem dados de quem comprou), cliques nos seus links curtos (data, página
                  de origem e tipo de navegador) e os conteúdos que você registrar no portal.
                </li>
                <li>Dados de acesso: e-mail, senha (guardada só de forma cifrada) e registros de login.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-1 font-bold">3. Para que usamos</h2>
              <ul className="list-disc space-y-1 pl-5">
                <li>Analisar a sua inscrição no programa de influenciadores.</li>
                <li>Enviar produtos para o seu endereço.</li>
                <li>Calcular e pagar comissões e cumprir obrigações fiscais.</li>
                <li>Mostrar os seus resultados no portal e falar com você sobre o programa.</li>
                <li>Proteger o portal contra acessos indevidos.</li>
              </ul>
              <p className="mt-1">
                Base legal: [consentimento (art. 7º, I), execução de contrato (art. 7º, V) e
                cumprimento de obrigação legal (art. 7º, II) da LGPD — confirmar com o jurídico].
              </p>
            </section>

            <section>
              <h2 className="mb-1 font-bold">4. Com quem compartilhamos</h2>
              <p>
                Apenas com fornecedores necessários para o portal funcionar: hospedagem (Vercel),
                banco de dados (Neon), envio de e-mail (Resend), plataforma de checkout (Yampi),
                catálogo da loja (Shopify) e transportadoras, para o envio de produtos. [Incluir
                ou remover fornecedores conforme a operação real.]
              </p>
            </section>

            <section>
              <h2 className="mb-1 font-bold">5. Por quanto tempo guardamos</h2>
              <p>
                Inscrições recusadas são apagadas [em até X dias]. Os dados de quem participa do
                programa ficam guardados enquanto durar a parceria e, depois, pelo prazo exigido
                por lei para registros fiscais [confirmar prazo].
              </p>
            </section>

            <section>
              <h2 className="mb-1 font-bold">6. Seus direitos</h2>
              <p>
                Você pode pedir, a qualquer momento, a confirmação e o acesso aos seus dados, a
                correção, a anonimização ou a exclusão, a portabilidade, informações sobre o
                compartilhamento e a revogação do consentimento (art. 18 da LGPD), pelo e-mail
                [e-mail do encarregado].
              </p>
            </section>

            <section>
              <h2 className="mb-1 font-bold">7. Segurança</h2>
              <p>
                O acesso ao portal é protegido por senha ou por link de uso único, com limite de
                tentativas. Senhas e links de acesso nunca são guardados em texto puro.
              </p>
            </section>
          </article>
        </Card>

        <p className="mt-4 text-center text-sm">
          <Link
            href="/inscricao"
            className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2"
          >
            Voltar para a inscrição
          </Link>
        </p>
      </div>
    </div>
  );
}
