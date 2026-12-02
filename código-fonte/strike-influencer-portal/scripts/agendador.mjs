// Agendador das tarefas diárias no Docker (no lugar dos crons da Vercel).
//
// Chama as mesmas rotas do vercel.json, nos mesmos horários (UTC), com o
// cabeçalho "Authorization: Bearer CRON_SECRET". Roda como um contêiner à
// parte, usando a mesma imagem do app: `node scripts/agendador.mjs`.
//
// Variáveis: CRON_SECRET (obrigatória) e APP_INTERNAL_URL (padrão http://app:3000).
// AGENDADOR_EXECUTAR_AGORA=1 roda todas as tarefas uma vez ao iniciar (útil para testar).

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const BASE = (process.env.APP_INTERNAL_URL ?? "http://app:3000").replace(/\/$/, "");
const SEGREDO = process.env.CRON_SECRET;
if (!SEGREDO) {
  console.error("[agendador] CRON_SECRET não definido; saindo.");
  process.exit(1);
}

/** Lê os agendamentos do vercel.json: uma fonte só para Vercel e Docker. */
function carregarTarefas() {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
  const { crons } = JSON.parse(readFileSync(join(raiz, "vercel.json"), "utf-8"));
  return crons.map(({ path, schedule }) => {
    const [minuto, hora] = schedule.split(" ").map(Number);
    if (!Number.isInteger(minuto) || !Number.isInteger(hora)) {
      throw new Error(`Agendamento não suportado (só "M H * * *"): ${path} ${schedule}`);
    }
    return { path, minuto, hora };
  });
}

/** Próximo instante (UTC) de uma tarefa diária, depois de `agora`. */
function proximaExecucao({ hora, minuto }, agora = new Date()) {
  const alvo = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate(), hora, minuto));
  if (alvo <= agora) alvo.setUTCDate(alvo.getUTCDate() + 1);
  return alvo;
}

async function executar(tarefa) {
  const inicio = Date.now();
  try {
    const resposta = await fetch(`${BASE}${tarefa.path}`, {
      headers: { Authorization: `Bearer ${SEGREDO}` },
      signal: AbortSignal.timeout(5 * 60 * 1000),
    });
    const corpo = (await resposta.text()).slice(0, 300);
    console.log(`[agendador] ${tarefa.path} → ${resposta.status} em ${Date.now() - inicio} ms ${corpo}`);
  } catch (erro) {
    console.error(`[agendador] ${tarefa.path} falhou:`, erro instanceof Error ? erro.message : erro);
  }
}

function agendar(tarefa) {
  const quando = proximaExecucao(tarefa);
  console.log(`[agendador] ${tarefa.path}: próxima execução ${quando.toISOString()}`);
  setTimeout(async () => {
    await executar(tarefa);
    agendar(tarefa);
  }, quando.getTime() - Date.now());
}

const tarefas = carregarTarefas();
if (process.env.AGENDADOR_EXECUTAR_AGORA === "1") {
  for (const tarefa of tarefas) await executar(tarefa);
}
for (const tarefa of tarefas) agendar(tarefa);
