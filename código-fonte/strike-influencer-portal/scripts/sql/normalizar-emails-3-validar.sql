-- PASSO 3 de 3 — rodar só quando o passo 1 não listar mais nenhuma colisão.
-- Passa a conferir também as linhas antigas: se ainda houver e-mail fora do
-- padrão, o comando falha e nada muda (é seguro tentar).
ALTER TABLE "Influencer" VALIDATE CONSTRAINT "Influencer_email_normalizado";
