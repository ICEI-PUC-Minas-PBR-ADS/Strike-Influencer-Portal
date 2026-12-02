-- LGPD: os avisos da Bestfy passam a ser gravados sem os dados pessoais do
-- cliente (nome, CPF, telefone, endereço e e-mail). Esta migração limpa os
-- avisos que já tinham sido gravados no modo de captura. Só dados; o schema
-- não muda.
UPDATE "BestfyEvento"
SET "payload" = "payload" - 'customer' - 'customerEmail'
WHERE "payload" ? 'customer' OR "payload" ? 'customerEmail';
