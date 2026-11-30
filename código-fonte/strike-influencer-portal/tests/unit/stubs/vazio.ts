// Stub para "server-only" e "@/lib/prisma" nos testes unitários.
// Os testes cobrem só funções puras; nada daqui deve ser chamado.
export const prisma = new Proxy(
  {},
  {
    get() {
      throw new Error("Teste unitário tentou usar o Prisma; mova a consulta para um teste de integração.");
    },
  },
);
const vazio = {};
export default vazio;
