#!/usr/bin/env bash
# Suíte de verificação ponta a ponta do Strike Influencer Portal.
#
# Roda por curl contra uma instância local em MODO DEMONSTRAÇÃO (sem credenciais
# da Yampi) apontando para um Postgres de desenvolvimento. NUNCA rodar contra
# produção: a semeadura apaga o banco e os testes de limite de tentativas
# bloqueariam o IP real.
#
# Pré-requisitos:
#   - Banco local migrado (ver README, seção "Como rodar").
#   - Servidor no ar: npm run dev (ou next start) em http://localhost:3000.
#   - ADMIN_PASSWORD definida no .env (o teste cria o primeiro dono com ela).
#
# Uso: bash tests/e2e/verificar.sh [URL_BASE]
set -u

BASE="${1:-http://localhost:3000}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-$(grep -s '^ADMIN_PASSWORD=' .env | cut -d= -f2-)}"
DONO_EMAIL="dono@teste.local"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# Cópia da saída, para no fim publicar as falhas como anotações do GitHub.
exec > >(tee "$TMP/saida.txt") 2>&1

PASSA=0; FALHA=0; N=0

# IP diferente a cada chamada para o limite de tentativas não derrubar a bateria.
ip_novo() { echo "10.$((RANDOM % 250)).$((RANDOM % 250)).$((RANDOM % 250 + 1))"; }

# confere "<descrição>" <esperado> <obtido>
confere() {
  N=$((N + 1))
  if [ "$2" = "$3" ]; then
    PASSA=$((PASSA + 1)); printf 'ok   %2d  %s\n' "$N" "$1"
  else
    FALHA=$((FALHA + 1)); printf 'ERRO %2d  %s (esperado "%s", veio "%s")\n' "$N" "$1" "$2" "$3"
  fi
}

# contem "<descrição>" <agulha> <arquivo>  (sem diferenciar maiúsculas)
contem() {
  N=$((N + 1))
  if grep -qi "$2" "$3"; then
    PASSA=$((PASSA + 1)); printf 'ok   %2d  %s\n' "$N" "$1"
  else
    FALHA=$((FALHA + 1)); printf 'ERRO %2d  %s (não achou "%s")\n' "$N" "$1" "$2"
  fi
}

# status <método> <caminho> [curl extra...]  → código HTTP
status() {
  local metodo="$1" caminho="$2"; shift 2
  curl -s -o /dev/null -w '%{http_code}' -X "$metodo" \
    -H "X-Forwarded-For: $(ip_novo)" "$@" "$BASE$caminho"
}

# destino <método> <caminho> [curl extra...]  → cabeçalho Location
destino() {
  local metodo="$1" caminho="$2"; shift 2
  curl -s -o /dev/null -w '%{redirect_url}' -X "$metodo" \
    -H "X-Forwarded-For: $(ip_novo)" "$@" "$BASE$caminho" | sed "s|$BASE||"
}

echo "== A. Páginas públicas e modo demonstração =="

confere "página inicial responde"            200 "$(status GET /)"
confere "tela de login do influenciador"     200 "$(status GET /login)"
confere "tela de inscrição pública"          200 "$(status GET /inscricao)"
confere "tela de login do admin"             200 "$(status GET /admin/login)"
confere "/admin sem sessão redireciona"      307 "$(status GET /admin)"
confere "/dashboard sem sessão redireciona"  307 "$(status GET /dashboard)"

confere "login sem senha pede senha (modo demo)" "/login?error=password_required" \
  "$(destino POST /api/login -F email=alguem@exemplo.com)"

# A suíte roda contra next start (produção) sem ENABLE_SHOPIFY_OAUTH: rotas desligadas.
confere "OAuth do Shopify desligado em produção (start)"    404 "$(status GET /api/shopify/oauth/start)"
confere "OAuth do Shopify desligado em produção (callback)" 404 "$(status GET /api/shopify/oauth/callback)"

confere "cron sem segredo é recusado" 401 "$(status GET /api/cron/sync-orders)"
CRON_SECRET="${CRON_SECRET:-$(grep -s '^CRON_SECRET=' .env | cut -d= -f2-)}"
curl -s -H "Authorization: Bearer $CRON_SECRET" -H "X-Forwarded-For: $(ip_novo)" \
  "$BASE/api/cron/sync-orders" > "$TMP/cron.json"
# AR-04: sem credenciais, o checkout de demonstração responde listas vazias e se identifica.
contem "cron em modo demo responde pelo checkout de demonstração" "\"provider\":\"demo\"" "$TMP/cron.json"
contem "cron em modo demo não varre nada" "\"scanned\":0" "$TMP/cron.json"
confere "limpeza de tentativas sem segredo é recusada" 401 "$(status GET /api/cron/limpar-tentativas)"
curl -s -H "Authorization: Bearer $CRON_SECRET" -H "X-Forwarded-For: $(ip_novo)" \
  "$BASE/api/cron/limpar-tentativas" > "$TMP/limpeza.json"
contem "limpeza de tentativas roda com o segredo" '"apagados"' "$TMP/limpeza.json"

curl -s -D "$TMP/cab.txt" -o /dev/null -H "X-Forwarded-For: $(ip_novo)" "$BASE/"
contem "cabeçalho X-Content-Type-Options"  "x-content-type-options: nosniff" "$TMP/cab.txt"
contem "cabeçalho X-Frame-Options"         "x-frame-options" "$TMP/cab.txt"
contem "cabeçalho Referrer-Policy"         "referrer-policy" "$TMP/cab.txt"
N=$((N + 1)); if grep -qi "x-powered-by" "$TMP/cab.txt"; then
  FALHA=$((FALHA + 1)); echo "ERRO $N  X-Powered-By deveria estar desligado"
else
  PASSA=$((PASSA + 1)); echo "ok   $N  X-Powered-By desligado"
fi

echo "== B. Admin: primeiro login, sessão e limites =="

confere "senha errada no admin volta com erro" "/admin/login?error=1" \
  "$(destino POST /api/admin/login -F email=$DONO_EMAIL -F password=senha-errada)"

confere "login do admin cria o dono e entra" "/admin/panorama" \
  "$(destino POST /api/admin/login -c "$TMP/admin.txt" -F email=$DONO_EMAIL -F "password=$ADMIN_PASSWORD")"

confere "/admin com sessão responde" 200 "$(status GET /admin -b "$TMP/admin.txt")"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin" > "$TMP/admin.html"
contem "faixa de modo demonstração aparece" "demonstra" "$TMP/admin.html"

confere "rota de escrita sem sessão é 401" 401 "$(status POST /api/admin/influencers)"
confere "semeadura sem sessão é 401"       401 "$(status POST /api/admin/demo-seed)"

# Limite de tentativas: mesmas credenciais erradas, MESMO IP, 6 vezes.
IP_FIXO="10.254.254.254"
for i in 1 2 3 4 5; do
  curl -s -o /dev/null -X POST -H "X-Forwarded-For: $IP_FIXO" \
    -F email=bloqueio@teste.local -F password=errada "$BASE/api/admin/login"
done
confere "6ª tentativa no mesmo IP é bloqueada" "/admin/login?error=bloqueado" \
  "$(curl -s -o /dev/null -w '%{redirect_url}' -X POST -H "X-Forwarded-For: $IP_FIXO" \
     -F email=bloqueio@teste.local -F password=errada "$BASE/api/admin/login" | sed "s|$BASE||")"

echo "== C. Semeadura de demonstração =="

DEST="$(destino POST /api/admin/demo-seed -b "$TMP/admin.txt")"
confere "semeadura carrega 49 pedidos" "/admin?demo=semeado&pedidos=49" "$DEST"
DEST="$(destino POST /api/admin/demo-seed -b "$TMP/admin.txt")"
confere "semeadura é idempotente (49 de novo)" "/admin?demo=semeado&pedidos=49" "$DEST"

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin" > "$TMP/admin2.html"
contem "influenciadora Ana semeada aparece"   "Ana Souza"  "$TMP/admin2.html"
contem "cupom ANA10 aparece na listagem"      "ANA10"      "$TMP/admin2.html"

# Estorno após pagamento: a semeadura estorna, ontem, um pedido da Ana no mês
# passado, cuja comissão foi paga há 3 dias (mesma conta de mês da semeadura, em UTC).
MES_PASSADO="$(date -u -d '-30 days' +%Y-%m)"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin?month=$MES_PASSADO" > "$TMP/admin-mes.html"
contem "estorno após pagamento sinalizado no mês pago" "Estorno após pagamento" "$TMP/admin-mes.html"

echo "== D. Influenciador =="

confere "senha errada do influenciador" "/login?error=invalid" \
  "$(destino POST /api/login -F email=ana@demo.strike -F password=errada)"

confere "login da Ana entra no painel" "/dashboard" \
  "$(destino POST /api/login -c "$TMP/ana.txt" -F email=ana@demo.strike -F password=demo12345)"

confere "login com e-mail em maiúsculas e espaços entra (e-mail normalizado)" "/dashboard" \
  "$(destino POST /api/login -F "email= ANA@Demo.Strike " -F password=demo12345)"

confere "painel da Ana responde"        200 "$(status GET /dashboard -b "$TMP/ana.txt")"
# Registro de conteúdo pelo influenciador oculto por enquanto (lib/content/feature.ts).
# Com loading.tsx o Next responde 200 e o 404 vem no corpo do stream; o que
# importa é: a página "não encontrada" aparece e nada da tela de conteúdos vaza.
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard/content" > "$TMP/conteudo-oculto.html"
N=$((N + 1))
if grep -qE "NEXT_HTTP_ERROR_FALLBACK;404|não encontrada" "$TMP/conteudo-oculto.html" \
   && ! grep -q "Seus conteúdos" "$TMP/conteudo-oculto.html" && ! grep -q 'name="productId"' "$TMP/conteudo-oculto.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  tela de conteúdos oculta para a Ana (não encontrada, sem vazar o formulário)"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  tela de conteúdos oculta para a Ana"
fi
confere "tela de links da Ana"          200 "$(status GET /dashboard/links -b "$TMP/ana.txt")"
# Conquistas (mérito): carga do mês, peças recebidas e comissões pagas.
confere "tela de conquistas da Ana"     200 "$(status GET /dashboard/conquistas -b "$TMP/ana.txt")"
confere "conquistas sem login vão para o login" 307 "$(status GET /dashboard/conquistas)"
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard/conquistas" > "$TMP/conquistas.html"
contem "conquistas mostram a carga do mês" "Carga de" "$TMP/conquistas.html"
contem "conquistas mostram a escada de níveis" "Como a carga sobe" "$TMP/conquistas.html"
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard" > "$TMP/painel-carga.html"
contem "painel mostra a faixa de carga com o caminho para Conquistas" "Ver suas conquistas" "$TMP/painel-carga.html"
confere "influenciador não entra no admin" 307 "$(status GET /admin -b "$TMP/ana.txt")"

# TD-01: data malformada na URL não pode derrubar o painel (era erro de servidor)
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" \
  "$BASE/dashboard?from=9999-99-99&to=lixo" > "$TMP/td01.html"
N=$((N + 1))
if grep -q "Olá," "$TMP/td01.html" && ! grep -qi "Invalid value for argument" "$TMP/td01.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  data malformada na URL cai no período padrão (TD-01)"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  data malformada na URL derruba o painel (TD-01)"
fi
confere "rota do admin nega influenciador" 401 "$(status POST /api/admin/demo-seed -b "$TMP/ana.txt")"

echo "== D1. Inscrição pública não revela e-mails cadastrados =="

# inscrever <email> [campos extras...]  → destino do redirect
# Telefone sem parênteses: no curl -F, um valor que começa com "(" abre uma
# parte multipart aninhada e corrompe o formulário inteiro. Pelo mesmo motivo o
# Instagram vai sem "@" (um valor que começa com "@" o curl lê como arquivo).
inscrever() {
  local email="$1"; shift
  destino POST /api/influencers/apply -F "name=Teste E2E" -F "email=$email" -F "phone=11 91234-5678" \
    -F "cpf=529.982.247-25" -F shirtSize=M -F "addressStreet=Rua A" -F addressNumber=10 \
    -F "addressNeighborhood=Centro" -F "addressCity=São Paulo" -F addressState=SP \
    -F addressZip=01000-000 -F desiredCouponCode=TESTE10 -F aceitePrivacidade=on \
    -F "instagram=teste.e2e.$RANDOM" "$@"
}
confere "inscrição com e-mail novo"                         "/inscricao?enviado=1" "$(inscrever "novo.$RANDOM@teste.local")"
confere "inscrição com e-mail já cadastrado: mesma resposta" "/inscricao?enviado=1" "$(inscrever "ANA@demo.strike")"
confere "cadastro existente não foi alterado (Ana ainda entra)" "/dashboard" \
  "$(destino POST /api/login -F email=ana@demo.strike -F password=demo12345)"

# LGPD: consentimento obrigatório e CPF pelos dígitos verificadores
confere "inscrição sem aceitar a política é recusada" "/inscricao?error=consentimento" \
  "$(destino POST /api/influencers/apply -F "name=Sem Aceite" -F "email=sem.aceite.$RANDOM@teste.local" \
     -F "phone=11912345678" -F "cpf=529.982.247-25" -F shirtSize=M -F "addressStreet=Rua A" \
     -F addressNumber=10 -F addressNeighborhood=Centro -F "addressCity=São Paulo" -F addressState=SP \
     -F addressZip=01000-000 -F desiredCouponCode=SEM10)"
confere "inscrição com CPF inválido é recusada" "/inscricao?error=cpf" \
  "$(inscrever "cpf.invalido.$RANDOM@teste.local" -F "cpf=529.982.247-26")"
confere "política de privacidade responde" 200 "$(status GET /privacidade)"
curl -s -H "X-Forwarded-For: $(ip_novo)" "$BASE/privacidade" > "$TMP/privacidade.html"
contem "política marcada para revisão jurídica" "REVISAR COM JURÍDICO" "$TMP/privacidade.html"

echo "== D2. Links curtos: robôs não contam, redirect sempre funciona =="

# Total de cliques da Ana no painel (StatTile "Cliques nos links").
cliques_da_ana() {
  curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard" \
    | grep -o 'Cliques nos links</div><div class="[^"]*">[0-9]*' | grep -o '[0-9]*$'
}
SLUG="$(curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard/links" \
  | grep -o '/l/[A-Za-z0-9_-]\{4,\}' | head -1 | cut -d/ -f3)"
ANTES="$(cliques_da_ana)"
UA_CHROME="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36"
confere "prévia do WhatsApp é redirecionada" 302 "$(status GET "/l/$SLUG" -A "WhatsApp/2.23.20.0 A")"
confere "robô da Meta é redirecionado"       302 "$(status GET "/l/$SLUG" -A "facebookexternalhit/1.1")"
confere "HEAD é redirecionado"               302 "$(curl -s -o /dev/null -w '%{http_code}' -I -A "$UA_CHROME" "$BASE/l/$SLUG")"
confere "navegador é redirecionado"          302 "$(status GET "/l/$SLUG" -A "$UA_CHROME")"
sleep 2  # after() grava depois da resposta
confere "só o acesso do navegador virou clique" "$((ANTES + 1))" "$(cliques_da_ana)"
confere "slug inexistente volta para a home" "/" "$(destino GET /l/nao-existe-123 -A "$UA_CHROME")"

echo "== D3. Link de acesso por e-mail: abrir não consome, só o botão Entrar =="

TOKEN_FALSO="AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"  # 43 caracteres, formato válido
confere "GET antigo do link só leva à página intermediária" "/login/entrar?token=$TOKEN_FALSO" \
  "$(destino GET "/api/login/verify?token=$TOKEN_FALSO")"
confere "GET com lixo no token volta ao login" "/login?error=expired" \
  "$(destino GET "/api/login/verify?token=lixo")"
curl -s -H "X-Forwarded-For: $(ip_novo)" "$BASE/login/entrar?token=$TOKEN_FALSO" > "$TMP/entrar.html"
contem "página intermediária avisa link vencido" "Link vencido" "$TMP/entrar.html"
confere "POST com token inexistente é recusado" "/login?error=expired" \
  "$(destino POST /api/login/verify -F token=$TOKEN_FALSO)"

# Caminho feliz: precisa gravar um token no banco (o modo demonstração não
# envia e-mail). Roda quando há psql e DATABASE_URL (o CI tem os dois).
DB_URL="${DATABASE_URL:-$(grep -s '^DATABASE_URL=' .env | cut -d= -f2- | tr -d '"')}"
DB_URL="${DB_URL%%\?*}"  # psql não aceita parâmetros do Prisma como ?schema=
if command -v psql >/dev/null && [ -n "$DB_URL" ]; then
  TOKEN_OK="$(head -c 32 /dev/urandom | base64 | tr '+/' '-_' | tr -d '=\n' | cut -c1-43)"
  HASH_OK="$(printf %s "$TOKEN_OK" | sha256sum | cut -d' ' -f1)"
  psql "$DB_URL" -q -v ON_ERROR_STOP=1 -c "INSERT INTO \"LoginToken\"(\"id\",\"tokenHash\",\"influencerId\",\"expiresAt\")
    SELECT 'e2e-'||md5(random()::text), '$HASH_OK', \"id\", now() + interval '10 minutes'
    FROM \"Influencer\" WHERE \"email\"='ana@demo.strike'" >/dev/null
  curl -s -H "X-Forwarded-For: $(ip_novo)" "$BASE/login/entrar?token=$TOKEN_OK" > "$TMP/entrar-ok.html"
  contem "token válido mostra o botão Entrar" 'action="/api/login/verify"' "$TMP/entrar-ok.html"
  curl -s -o /dev/null -H "X-Forwarded-For: $(ip_novo)" "$BASE/api/login/verify?token=$TOKEN_OK"
  confere "abrir o link (GET) não gastou o token; POST entra" "/dashboard" \
    "$(destino POST /api/login/verify -F token=$TOKEN_OK)"
  confere "token é de uso único" "/login?error=expired" \
    "$(destino POST /api/login/verify -F token=$TOKEN_OK)"
  N_HASH="$(psql "$DB_URL" -tAc "SELECT count(*) FROM \"LoginToken\" WHERE \"tokenHash\"='$TOKEN_OK'")"
  confere "banco não guarda o token em texto puro" "0" "$N_HASH"
else
  echo "pula D3 (caminho feliz): sem psql ou DATABASE_URL"
fi

echo "== D4. Trocar a senha derruba as outras sessões do influenciador =="

destino POST /api/login -c "$TMP/ana-cel.txt" -F email=ana@demo.strike -F password=demo12345 >/dev/null
destino POST /api/login -c "$TMP/ana-pc.txt"  -F email=ana@demo.strike -F password=demo12345 >/dev/null
# Troca para a mesma senha: o que importa é a troca, e as próximas seções seguem com demo12345.
confere "troca de senha no computador" "/dashboard/security?success=1" \
  "$(destino POST /api/dashboard/security -b "$TMP/ana-pc.txt" -c "$TMP/ana-pc.txt" \
     -F password=demo12345 -F confirmPassword=demo12345)"
curl -s -b "$TMP/ana-cel.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard" > "$TMP/cel.html"
N=$((N + 1))
if grep -q "/login" "$TMP/cel.html" && ! grep -q "Cliques nos links" "$TMP/cel.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  sessão antiga (celular) caiu sem vazar o painel"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  sessão antiga (celular) deveria ter caído"
fi
curl -s -b "$TMP/ana-pc.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard" > "$TMP/pc.html"
contem "aparelho que trocou a senha continua logado" "Cliques nos links" "$TMP/pc.html"
contem "painel mostra a comissão dos últimos 6 meses" "Sua comissão nos últimos 6 meses" "$TMP/pc.html"
contem "painel mostra o cupom para copiar" "Copiar cupom" "$TMP/pc.html"

echo "== E. Níveis de acesso do admin =="

confere "login do gestor semeado" "/admin/panorama" \
  "$(destino POST /api/admin/login -c "$TMP/gestor.txt" -F email=gestor@demo.strike -F password=demo12345)"
confere "login do leitura semeado" "/admin/panorama" \
  "$(destino POST /api/admin/login -c "$TMP/leitura.txt" -F email=leitura@demo.strike -F password=demo12345)"

# id de um influenciador semeado, lido da própria listagem (link de edição)
ID_INFLU="$(grep -o '/admin/influencers/[a-z0-9]\{20,\}/edit' "$TMP/admin2.html" | head -1 | cut -d/ -f4)"

confere "leitura não escreve (toggle-status)" "/admin?erro=sem-permissao" \
  "$(destino POST "/api/admin/influencers/$ID_INFLU/toggle-status" -b "$TMP/leitura.txt")"
# O destino carrega o código do toast (FE-04): /admin?ok=influenciador-(des)ativado
DEST_TOGGLE="$(destino POST "/api/admin/influencers/$ID_INFLU/toggle-status" -b "$TMP/gestor.txt")"
N=$((N + 1))
case "$DEST_TOGGLE" in
  "/admin?ok=influenciador-ativado"|"/admin?ok=influenciador-desativado")
    PASSA=$((PASSA + 1)); echo "ok   $N  gestor escreve (toggle-status, com aviso de resultado)";;
  *)
    FALHA=$((FALHA + 1)); echo "ERRO $N  gestor escreve (toggle-status) (veio \"$DEST_TOGGLE\")";;
esac
# devolve ao estado anterior
curl -s -o /dev/null -X POST -H "X-Forwarded-For: $(ip_novo)" \
  -b "$TMP/gestor.txt" "$BASE/api/admin/influencers/$ID_INFLU/toggle-status"

# Com loading.tsx (FE-01) o Next responde 200 e o redirect vem no corpo do
# stream; o que importa é: redireciona para sem-permissao E nada da tela vaza.
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/users/admins" > "$TMP/admins-gestor.html"
N=$((N + 1))
if grep -q "sem-permissao" "$TMP/admins-gestor.html" && ! grep -q "Histórico de ações" "$TMP/admins-gestor.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  tela de administradores nega gestor (redirect sem vazar conteúdo)"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  tela de administradores nega gestor"
fi
confere "tela de administradores abre p/ dono" 200 "$(status GET /admin/users/admins -b "$TMP/admin.txt")"

echo "== F. Aprovação e recusa de inscrição (AR-02) =="

# A semeadura deixa a Eduarda pendente; o gestor aprova com cupom digitado.
ID_PEND="$(curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/influencers/pending" \
  | grep -o '/admin/influencers/[a-z0-9]\{20,\}/approve' | head -1 | cut -d/ -f4)"

confere "aprovar pendente com cupom digitado" "/admin/influencers/pending?ok=influenciador-aprovado" \
  "$(destino POST "/api/admin/influencers/$ID_PEND/approve" -b "$TMP/gestor.txt" \
     -F couponCode=EDU10 -F discountType=percentage -F discountValue=10 -F initialPassword=senha-edu-123)"

confere "aprovar de novo (duplo clique) não é erro nem duplica" "/admin/influencers/pending?ok=influenciador-aprovado" \
  "$(destino POST "/api/admin/influencers/$ID_PEND/approve" -b "$TMP/gestor.txt" \
     -F couponCode=EDU10 -F discountType=percentage -F discountValue=10 -F initialPassword=outra-senha-999)"

confere "aprovada entra com a senha da PRIMEIRA aprovação" "/dashboard" \
  "$(destino POST /api/login -c "$TMP/edu.txt" -F email=eduarda@demo.strike -F password=senha-edu-123)"

# O coupon_taken exige uma pendente ainda não decidida: re-semeia e tenta
# aprovar a nova pendente com o cupom da Ana.
curl -s -o /dev/null -X POST -H "X-Forwarded-For: $(ip_novo)" -b "$TMP/admin.txt" "$BASE/api/admin/demo-seed"
ID_PEND2="$(curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/influencers/pending" \
  | grep -o '/admin/influencers/[a-z0-9]\{20,\}/approve' | head -1 | cut -d/ -f4)"
confere "cupom já mapeado é recusado na pendente nova" "/admin/influencers/$ID_PEND2/approve?error=coupon_taken" \
  "$(destino POST "/api/admin/influencers/$ID_PEND2/approve" -b "$TMP/admin.txt" \
     -F couponCode=ANA10 -F discountType=percentage -F discountValue=10 -F initialPassword=qualquer-123)"

confere "recusar a pendente" "/admin/influencers/pending?ok=inscricao-recusada" \
  "$(destino POST "/api/admin/influencers/$ID_PEND2/reject" -b "$TMP/admin.txt")"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/influencers/pending" > "$TMP/pend.html"
N=$((N + 1))
if grep -q "Eduarda" "$TMP/pend.html"; then
  FALHA=$((FALHA + 1)); echo "ERRO $N  pendente recusada ainda aparece na lista"
else
  PASSA=$((PASSA + 1)); echo "ok   $N  pendente recusada some da lista"
fi

echo "== G. Paginação e busca (FE-08) =="

# Página inválida nunca pode dar erro de servidor: cai na 1 ou na última.
for PG in abc -1 9999; do
  confere "/admin?page=$PG responde"           200 "$(status GET "/admin?page=$PG" -b "$TMP/admin.txt")"
  confere "/admin/shipments?page=$PG responde" 200 "$(status GET "/admin/shipments?page=$PG" -b "$TMP/admin.txt")"
  confere "/admin/content?page=$PG responde"   200 "$(status GET "/admin/content?status=all&page=$PG" -b "$TMP/admin.txt")"
done
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin?page=9999" > "$TMP/pg9999.html"
contem "página acima do total mostra a última (lista não vem vazia)" "Ana Souza" "$TMP/pg9999.html"

# Busca no servidor por nome, e-mail ou cupom, sem diferenciar maiúsculas.
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin?q=ANA" > "$TMP/busca.html"
contem "busca por nome acha a Ana" "Ana Souza" "$TMP/busca.html"
N=$((N + 1)); if grep -q "Bruno Lima" "$TMP/busca.html"; then
  FALHA=$((FALHA + 1)); echo "ERRO $N  busca por nome ainda lista o Bruno"
else
  PASSA=$((PASSA + 1)); echo "ok   $N  busca por nome filtra os demais"
fi
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin?q=bruno15" > "$TMP/busca2.html"
contem "busca por cupom acha o Bruno" "Bruno Lima" "$TMP/busca2.html"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin?q=zzzz-nao-existe" > "$TMP/busca3.html"
contem "busca sem resultado avisa com o termo" "Nenhum influenciador encontrado" "$TMP/busca3.html"
LONGO="$(printf "a%.0s" $(seq 1 300))"
confere "busca com 300 caracteres é aceita (cortada no servidor)" 200 "$(status GET "/admin?q=$LONGO" -b "$TMP/admin.txt")"

# A seção F re-semeou o banco (ids novos): a Ana precisa entrar de novo.
confere "Ana entra de novo após a re-semeadura" "/dashboard" \
  "$(destino POST /api/login -c "$TMP/ana.txt" -F email=ana@demo.strike -F password=demo12345)"
# Ana tem 22 pedidos na demonstração: com 20 por página, o período inteiro dá 2 páginas.
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard?from=2000-01-01&to=2099-12-31" > "$TMP/ped1.html"
contem "painel da Ana pagina os pedidos (página 1 de 2)" "Página 1 de 2" "$TMP/ped1.html"
contem "total de registros é o do período, não da página" "22 registros" "$TMP/ped1.html"
# Com loading.tsx o conteúdo vem no fluxo RSC, onde o & aparece como &.
N=$((N + 1)); if grep -qE "from=2000-01-01(&amp;|\\u0026|&)to=2099-12-31(&amp;|\\u0026|&)page=2" "$TMP/ped1.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  link da próxima página mantém o filtro de datas"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  link da próxima página não mantém o filtro de datas"
fi
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard?from=2000-01-01&to=2099-12-31&page=2" > "$TMP/ped2.html"
contem "página 2 dos pedidos abre" "Página 2 de 2" "$TMP/ped2.html"
contem "página 2 mantém o total de registros do período" "22 registros" "$TMP/ped2.html"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin" > "$TMP/admin-busca.html"
contem "campo de busca presente no /admin" "role=\"searchbox\"" "$TMP/admin-busca.html"

echo "== H. Checkout de demonstração (AR-04) =="

confere "resincronizar pedidos em modo demo é no-op e volta ao admin" "/admin" \
  "$(destino POST /api/admin/sync-orders -b "$TMP/admin.txt")"
curl -s -H "Authorization: Bearer $CRON_SECRET" -H "X-Forwarded-For: $(ip_novo)" \
  "$BASE/api/cron/sync-coupons" > "$TMP/cron-cupons.json"
contem "cron de cupons em modo demo não atualiza nada" "\"updated\":0" "$TMP/cron-cupons.json"
# A tela de novo influenciador abre com os campos de cupom digitado (sem chamar a Yampi).
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/influencers/new" > "$TMP/novo.html"
contem "novo influenciador em modo demo pede cupom digitado" "name=\"couponCode\"" "$TMP/novo.html"

echo "== I. Conteúdo registrado pela equipe, com modelo (FT-01b) =="

# Data de hoje no horário de Brasília (o runner do CI roda em UTC).
HOJE="$(TZ=America/Sao_Paulo date +%Y-%m-%d)"

# O influenciador não registra mais conteúdo: rota fechada e item fora do menu.
confere "registro de conteúdo pelo influenciador fechado" 404 \
  "$(status POST /api/dashboard/content -b "$TMP/ana.txt" -F type=REEL -F network=INSTAGRAM -F "publishedAt=$HOJE")"
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard" > "$TMP/painel-menu.html"
N=$((N + 1)); if grep -q "/dashboard/links" "$TMP/painel-menu.html" && ! grep -q "/dashboard/content" "$TMP/painel-menu.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  menu do influenciador sem Conteúdos"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  menu do influenciador sem Conteúdos"
fi

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content/new" > "$TMP/conteudo-novo.html"
contem "formulário de registro da equipe tem o campo Modelo" "name=\"productId\"" "$TMP/conteudo-novo.html"
# id de um produto do catálogo, lido do select da tela de links da Ana (o conteúdo vem no fluxo RSC, com aspas escapadas)
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard/links" > "$TMP/links-prod.html"
ID_PROD="$(grep -o 'value\\\?":\\\?"[a-z0-9]\{20,\}\\\?"' "$TMP/links-prod.html" | head -1 | grep -o '[a-z0-9]\{20,\}')"
[ -z "$ID_PROD" ] && ID_PROD="$(grep -o 'value="[a-z0-9]\{20,\}"' "$TMP/links-prod.html" | head -1 | cut -d'"' -f2)"
N=$((N + 1)); if [ -n "$ID_PROD" ]; then
  PASSA=$((PASSA + 1)); echo "ok   $N  catálogo listado no select de produto"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  nenhum produto no select de produto"
fi
ID_ANA="$(curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin?q=ana" \
  | grep -o '/admin/influencers/[a-z0-9]\{20,\}/edit' | head -1 | cut -d/ -f4)"

confere "equipe registra conteúdo com modelo (já conferido)" "/admin/content?status=all&ok=conteudo-registrado-equipe" \
  "$(destino POST /api/admin/content -b "$TMP/admin.txt" -F "influencerId=$ID_ANA" -F type=REEL -F network=INSTAGRAM \
     -F "publishedAt=$HOJE" -F "productId=$ID_PROD" -F note=reel-com-modelo-e2e)"
confere "equipe registra conteúdo sem modelo" "/admin/content?status=all&ok=conteudo-registrado-equipe" \
  "$(destino POST /api/admin/content -b "$TMP/admin.txt" -F "influencerId=$ID_ANA" -F type=POST -F network=TIKTOK \
     -F "publishedAt=$HOJE" -F note=post-sem-modelo-e2e)"
confere "modelo inexistente é recusado" "/admin/content/new?error=invalid&influencerId=$ID_ANA" \
  "$(destino POST /api/admin/content -b "$TMP/admin.txt" -F "influencerId=$ID_ANA" -F type=POST -F network=INSTAGRAM \
     -F "publishedAt=$HOJE" -F productId=naoexiste123456789012)"
confere "leitura não registra conteúdo" "/admin?erro=sem-permissao" \
  "$(destino POST /api/admin/content -b "$TMP/leitura.txt" -F "influencerId=$ID_ANA" -F type=POST -F network=INSTAGRAM \
     -F "publishedAt=$HOJE")"

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content?status=all" > "$TMP/conteudo-admin.html"
contem "tela de conferência tem a coluna Modelo" ">Modelo<" "$TMP/conteudo-admin.html"
contem "tela de conferência lista o reel registrado" "reel-com-modelo-e2e" "$TMP/conteudo-admin.html"
# 7 conteúdos semeados sem modelo + o post sem modelo = 8 "Sem modelo informado"; o reel tem modelo.
# Com loading.tsx cada texto sai duas vezes (HTML inicial + fluxo RSC): 8 × 2 = 16.
SEM_MODELO="$(grep -o "Sem modelo informado" "$TMP/conteudo-admin.html" | wc -l | tr -d ' ')"
confere "só o reel com modelo foge do 'Sem modelo informado' (8 de 9, ×2 pelo fluxo RSC)" 16 "$SEM_MODELO"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/users/admins" > "$TMP/historico-registro.html"
contem "histórico registra o conteúdo lançado pela equipe" "Registrou conteúdo pelo influenciador" "$TMP/historico-registro.html"
confere "página inválida no painel do influenciador" 200 "$(status GET "/dashboard?page=abc" -b "$TMP/ana.txt")"

echo "== J. Conteúdo conferido entra na pontuação =="

# Gestor (não só o dono) confere e corrige o conteúdo registrado pelo influenciador.
confere "gestor entra de novo após a re-semeadura" "/admin/panorama" \
  "$(destino POST /api/admin/login -c "$TMP/gestor.txt" -F email=gestor@demo.strike -F password=demo12345)"
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content?status=pending" > "$TMP/conf-pend.html"
ID_CONT="$(grep -o '/admin/content/[a-z0-9]\{20,\}/edit' "$TMP/conf-pend.html" | head -1 | cut -d/ -f4)"
N=$((N + 1)); if [ -n "$ID_CONT" ]; then
  PASSA=$((PASSA + 1)); echo "ok   $N  lista de conferência tem o link Editar"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  lista de conferência sem link Editar"
fi
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content/$ID_CONT/edit" > "$TMP/conf-edit.html"
contem "tela de edição abre para o gestor" "Salvar e marcar conferido" "$TMP/conf-edit.html"

# Leitura não edita: nem a tela nem a rota.
curl -s -b "$TMP/leitura.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content/$ID_CONT/edit" > "$TMP/conf-edit-leitura.html"
N=$((N + 1))
if grep -q "sem-permissao" "$TMP/conf-edit-leitura.html" && ! grep -q "Salvar e marcar conferido" "$TMP/conf-edit-leitura.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  tela de edição de conteúdo nega leitura"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  tela de edição de conteúdo nega leitura"
fi
curl -s -b "$TMP/leitura.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content?status=all" > "$TMP/conf-leitura.html"
N=$((N + 1))
if grep -q "Somente leitura" "$TMP/conf-leitura.html" && ! grep -q "/admin/content/[a-z0-9]\{20,\}/edit" "$TMP/conf-leitura.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  leitura vê os conteúdos sem as ações de conferência"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  leitura vê ações de conferência"
fi
confere "leitura não edita conteúdo (rota)" "/admin?erro=sem-permissao" \
  "$(destino POST "/api/admin/content/$ID_CONT/update" -b "$TMP/leitura.txt" \
     -F type=REEL -F network=INSTAGRAM -F "publishedAt=$HOJE" -F conferir=1)"
confere "envio de outro dono ou inexistente é recusado" \
  "/admin/content/$ID_CONT/edit?error=invalid&returnTo=%2Fadmin%2Fcontent" \
  "$(destino POST "/api/admin/content/$ID_CONT/update" -b "$TMP/gestor.txt" -F returnTo=/admin/content \
     -F type=REEL -F network=INSTAGRAM -F "publishedAt=$HOJE" -F shipmentId=naoexiste123456789012)"

confere "gestor corrige e marca conferido de uma vez" "/admin/content?ok=conteudo-salvo-conferido" \
  "$(destino POST "/api/admin/content/$ID_CONT/update" -b "$TMP/gestor.txt" -F returnTo=/admin/content \
     -F type=REEL -F network=INSTAGRAM -F "publishedAt=$HOJE" -F note=conferido-pelo-gestor-e2e -F conferir=1)"
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content/$ID_CONT/edit" > "$TMP/conf-edit2.html"
contem "edição gravada (observação nova)" "conferido-pelo-gestor-e2e" "$TMP/conf-edit2.html"
N=$((N + 1)); if grep -q "Salvar e marcar conferido" "$TMP/conf-edit2.html"; then
  FALHA=$((FALHA + 1)); echo "ERRO $N  conteúdo conferido ainda oferece 'Salvar e marcar conferido'"
else
  PASSA=$((PASSA + 1)); echo "ok   $N  conteúdo ficou conferido"
fi
confere "salvar sem conferir avisa só a atualização" "/admin/content?ok=conteudo-salvo" \
  "$(destino POST "/api/admin/content/$ID_CONT/update" -b "$TMP/gestor.txt" -F returnTo=/admin/content \
     -F type=REEL -F network=INSTAGRAM -F "publishedAt=$HOJE" -F note=conferido-pelo-gestor-e2e)"

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/analytics" > "$TMP/analises.html"
contem "Análises mostram o ranking de conteúdo conferido" "Mais conteúdo conferido" "$TMP/analises.html"
contem "Análises explicam os pesos da pontuação" "conteúdo 20%" "$TMP/analises.html"
confere "Análises ordenam por conteúdo" 200 "$(status GET "/admin/analytics?sort=contentPoints" -b "$TMP/admin.txt")"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/users/admins" > "$TMP/historico.html"
contem "histórico registra a conferência" "Conferiu conteúdo" "$TMP/historico.html"
contem "histórico registra a edição" "Editou conteúdo" "$TMP/historico.html"

echo "== K. Metas mensais =="

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/goals" > "$TMP/metas.html"
contem "tela de metas abre com a meta padrão editável" "Salvar meta padrão" "$TMP/metas.html"
contem "tela de metas lista os influenciadores ativos" "Ana Souza" "$TMP/metas.html"
contem "ajuste semeado da Ana aparece como ajustada" "Ajustada" "$TMP/metas.html"
# Ana é a primeira em ordem alfabética: o primeiro link "Ajustar" é o dela.
ID_ANA_META="$(grep -o '/admin/goals/[a-z0-9]\{20,\}' "$TMP/metas.html" | head -1 | cut -d/ -f4)"

curl -s -b "$TMP/leitura.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/goals" > "$TMP/metas-leitura.html"
N=$((N + 1))
if grep -q "Ana Souza" "$TMP/metas-leitura.html" && ! grep -q "Salvar meta padrão" "$TMP/metas-leitura.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  leitura vê as metas sem poder editar"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  leitura vê as metas sem poder editar"
fi
confere "leitura não altera a meta padrão (rota)" "/admin?erro=sem-permissao" \
  "$(destino POST /api/admin/goals/default -b "$TMP/leitura.txt" -F revenueTarget=1 -F contentTarget=1)"
confere "meta negativa é recusada" "/admin/goals?error=invalid" \
  "$(destino POST /api/admin/goals/default -b "$TMP/gestor.txt" -F revenueTarget=-5 -F contentTarget=1)"
confere "gestor salva a meta padrão" "/admin/goals?ok=meta-padrao-salva" \
  "$(destino POST /api/admin/goals/default -b "$TMP/gestor.txt" -F revenueTarget=2000 -F contentTarget=4)"

curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/goals/$ID_ANA_META" > "$TMP/meta-ana.html"
contem "tela de ajuste da meta da Ana" "Meta de Ana Souza" "$TMP/meta-ana.html"
# 1 conteúdo: a equipe registrou conteúdos da Ana hoje (seções I e J), então ela bate a meta de conteúdo.
confere "gestor ajusta a meta da Ana" "/admin/goals?ok=meta-ajustada" \
  "$(destino POST "/api/admin/goals/$ID_ANA_META" -b "$TMP/gestor.txt" -F revenueTarget=100000 -F contentTarget=1)"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/goals" > "$TMP/metas2.html"
contem "conteúdo registrado pela equipe conta na meta (meta batida)" "Meta batida" "$TMP/metas2.html"
curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard" > "$TMP/painel-meta.html"
contem "Ana vê a própria meta no painel" "Sua meta de" "$TMP/painel-meta.html"
contem "painel da Ana mostra a meta de vendas ajustada" "100.000,00" "$TMP/painel-meta.html"
N=$((N + 1)); if grep -q "Progresso da meta de conteúdos" "$TMP/painel-meta.html"; then
  FALHA=$((FALHA + 1)); echo "ERRO $N  painel da Ana mostra meta de conteúdo com o registro oculto"
else
  PASSA=$((PASSA + 1)); echo "ok   $N  meta de conteúdo fica fora do painel enquanto o registro está oculto"
fi

# Vigência: três meses atrás vale a meta padrão semeada daquele mês (R$ 1.200), não a nova.
MES_ANTIGO="$(TZ=America/Sao_Paulo date -d "$(TZ=America/Sao_Paulo date +%Y-%m-15) -3 month" +%Y-%m)"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/goals?month=$MES_ANTIGO" > "$TMP/metas-antigo.html"
contem "mês antigo mantém a meta que tinha" "1.200,00" "$TMP/metas-antigo.html"
contem "mês encerrado não é editável" "mês encerrado" "$TMP/metas-antigo.html"
confere "mês inválido na URL cai no mês atual" 200 "$(status GET "/admin/goals?month=abc" -b "$TMP/admin.txt")"

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/users/admins" > "$TMP/historico-metas.html"
contem "histórico registra a meta padrão" "Alterou a meta padrão" "$TMP/historico-metas.html"
contem "histórico registra o ajuste" "Ajustou meta de influenciador" "$TMP/historico-metas.html"

echo "== L. Prospecção de influenciadores =="

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects" > "$TMP/prosp.html"
contem "tela de prospecção mostra o funil" "Taxa de fechamento" "$TMP/prosp.html"
contem "tela de prospecção tem a análise por porte" "Candidatos em aberto por porte" "$TMP/prosp.html"
contem "candidatos semeados aparecem" "luiza_streetwear_demo" "$TMP/prosp.html"

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects?followUp=1" > "$TMP/prosp-venc.html"
N=$((N + 1))
if grep -q "rafa_skate_demo" "$TMP/prosp-venc.html" && grep -q "bia_fitstyle_demo" "$TMP/prosp-venc.html" \
   && ! grep -q "luiza_streetwear_demo" "$TMP/prosp-venc.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  filtro de contatos vencidos (atrasado e hoje entram; amanhã não)"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  filtro de contatos vencidos"
fi
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects?stage=CLOSED" > "$TMP/prosp-fech.html"
N=$((N + 1))
if grep -q "caio_moves_demo" "$TMP/prosp-fech.html" && ! grep -q "luiza_streetwear_demo" "$TMP/prosp-fech.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  filtro por etapa"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  filtro por etapa"
fi
for PG in abc 9999; do
  confere "/admin/prospects?page=$PG responde" 200 "$(status GET "/admin/prospects?page=$PG&sort=xyz&tier=zz" -b "$TMP/admin.txt")"
done

curl -s -b "$TMP/leitura.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects" > "$TMP/prosp-leitura.html"
N=$((N + 1))
if grep -q "luiza_streetwear_demo" "$TMP/prosp-leitura.html" && ! grep -q "Novo candidato" "$TMP/prosp-leitura.html" \
   && ! grep -q "/admin/prospects/[a-z0-9]\{20,\}" "$TMP/prosp-leitura.html"; then
  PASSA=$((PASSA + 1)); echo "ok   $N  leitura vê a prospecção sem editar"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  leitura vê a prospecção sem editar"
fi
confere "leitura não cadastra candidato (rota)" "/admin?erro=sem-permissao" \
  "$(destino POST /api/admin/prospects -b "$TMP/leitura.txt" -F name=X -F handle=x -F network=INSTAGRAM -F stage=IDENTIFIED)"

# --form-string: no curl -F, valor começando com "@" seria lido como arquivo.
confere "gestor cadastra candidato (@ e link normalizados, milhar e vírgula aceitos)" "/admin/prospects?ok=candidato-criado" \
  "$(destino POST /api/admin/prospects -b "$TMP/gestor.txt" -F "name=Nova Promessa" --form-string "handle=@Nova.Promessa_E2E" \
     -F network=INSTAGRAM -F followers=12.500 -F engagementRate=4,1 -F fitScore=4 -F stage=IDENTIFIED \
     -F email=e2e.nova@teste.local -F "nextContactAt=$HOJE")"
confere "mesmo perfil não entra duas vezes" "/admin/prospects/new?error=duplicado" \
  "$(destino POST /api/admin/prospects -b "$TMP/gestor.txt" -F "name=Outra" \
     -F "handle=https://www.instagram.com/nova.promessa_e2e/" -F network=INSTAGRAM -F stage=IDENTIFIED)"
confere "engajamento acima de 100% é recusado" "/admin/prospects/new?error=invalid" \
  "$(destino POST /api/admin/prospects -b "$TMP/gestor.txt" -F "name=Outra" -F handle=outra_e2e \
     -F network=INSTAGRAM -F engagementRate=150 -F stage=IDENTIFIED)"

curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects?q=nova.promessa" > "$TMP/prosp-busca.html"
contem "busca acha o candidato pelo @" "Nova Promessa" "$TMP/prosp-busca.html"
contem "seguidores digitados com milhar foram gravados" "12.500 seguidores" "$TMP/prosp-busca.html"
ID_PROSP="$(grep -o '/admin/prospects/[a-z0-9]\{20,\}' "$TMP/prosp-busca.html" | head -1 | cut -d/ -f4)"

confere "gestor move o candidato para Fechado" "/admin/prospects?ok=candidato-salvo" \
  "$(destino POST "/api/admin/prospects/$ID_PROSP/update" -b "$TMP/gestor.txt" -F "name=Nova Promessa" \
     -F handle=nova.promessa_e2e -F network=INSTAGRAM -F followers=12500 -F engagementRate=4.1 -F fitScore=5 \
     -F stage=CLOSED -F email=e2e.nova@teste.local)"
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects/$ID_PROSP" > "$TMP/prosp-edit.html"
contem "candidato fechado oferece o cadastro de influenciador" "Cadastrar como influenciador" "$TMP/prosp-edit.html"
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/influencers/new?prospectId=$ID_PROSP" > "$TMP/prosp-novo-inf.html"
contem "cadastro de influenciador vem preenchido pelo candidato" "e2e.nova@teste.local" "$TMP/prosp-novo-inf.html"
confere "candidato vira influenciador" "/admin?ok=influenciador-criado" \
  "$(destino POST /api/admin/influencers -b "$TMP/gestor.txt" -F "name=Nova Promessa" -F email=e2e.nova@teste.local \
     -F couponCode=NOVA10 -F discountType=percentage -F discountValue=10 -F initialPassword=senha-e2e-123 \
     -F "prospectId=$ID_PROSP")"
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects/$ID_PROSP" > "$TMP/prosp-edit2.html"
contem "candidato fica ligado ao influenciador" "Virou influenciador" "$TMP/prosp-edit2.html"

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/users/admins" > "$TMP/historico-prosp.html"
contem "histórico registra a mudança de etapa" "Mudou etapa de candidato" "$TMP/historico-prosp.html"
contem "histórico registra a conversão" "Cadastrou candidato como influenciador" "$TMP/historico-prosp.html"

confere "gestor exclui candidato" "/admin/prospects?ok=candidato-excluido" \
  "$(destino POST "/api/admin/prospects/$ID_PROSP/delete" -b "$TMP/gestor.txt")"
curl -s -b "$TMP/gestor.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/prospects?q=nova.promessa" > "$TMP/prosp-busca2.html"
contem "candidato excluído some da lista" "Nenhum candidato com esses filtros" "$TMP/prosp-busca2.html"
confere "influenciador criado continua entrando" "/dashboard" \
  "$(destino POST /api/login -c "$TMP/nova.txt" -F email=e2e.nova@teste.local -F password=senha-e2e-123)"

echo "== M. Análises para a equipe e exportação =="

curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/analytics" > "$TMP/analises2.html"
contem "Análises mostram os pontos de atenção" "Pontos de atenção" "$TMP/analises2.html"
contem "Análises mostram se as vendas pagaram os envios" "As vendas pagaram os envios" "$TMP/analises2.html"
contem "Análises comparam com o período anterior" "comparado com" "$TMP/analises2.html"
contem "Análises explicam de onde vem a pontuação" "Melhor geral" "$TMP/analises2.html"
for P in week quarter semiannual year; do
  confere "Análises por $P respondem" 200 "$(status GET "/admin/analytics?period=$P" -b "$TMP/admin.txt")"
done
confere "período inválido na URL não derruba as Análises" 200 "$(status GET "/admin/analytics?period=xyz&periodKey=abc" -b "$TMP/admin.txt")"

curl -s -D "$TMP/csv-cabecalhos.txt" -o "$TMP/analises.csv" -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" \
  "$BASE/api/admin/analytics/export?period=month"
contem "exportação responde CSV" "text/csv" "$TMP/csv-cabecalhos.txt"
contem "exportação vem como arquivo" "attachment; filename=" "$TMP/csv-cabecalhos.txt"
contem "CSV tem o cabeçalho em português" "Influenciador;Cupom;Status" "$TMP/analises.csv"
contem "CSV traz os influenciadores" "Ana Souza" "$TMP/analises.csv"
confere "leitura também exporta" 200 "$(status GET "/api/admin/analytics/export?period=month" -b "$TMP/leitura.txt")"
confere "exportação sem sessão é 401" 401 "$(status GET "/api/admin/analytics/export?period=month")"

echo "== N. Panorama da equipe =="

confere "Panorama sem sessão vai para o login" 307 "$(status GET /admin/panorama)"
confere "Panorama responde para o dono" 200 "$(status GET /admin/panorama -b "$TMP/admin.txt")"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/panorama" > "$TMP/panorama.html"
contem "Panorama está no menu" 'href="/admin/panorama"' "$TMP/panorama.html"
contem "Panorama mostra as vendas do mês até agora" "até agora" "$TMP/panorama.html"
contem "Panorama compara com o mesmo ponto do mês anterior" "mesmo ponto de" "$TMP/panorama.html"
contem "Panorama lista o que precisa de ação" "Precisa de você" "$TMP/panorama.html"
contem "Panorama mostra quem mais vendeu" "Quem mais vendeu em" "$TMP/panorama.html"
contem "Panorama mostra as metas do mês" "Abrir metas" "$TMP/panorama.html"
contem "Panorama mostra os últimos 6 meses" "Vendas dos últimos 6 meses" "$TMP/panorama.html"
confere "gestor entra pelo Panorama" "/admin/panorama" \
  "$(destino POST /api/admin/login -c "$TMP/gestor-n.txt" -F email=gestor@demo.strike -F password=demo12345)"
confere "gestor abre o Panorama" 200 "$(status GET /admin/panorama -b "$TMP/gestor-n.txt")"
confere "leitura entra pelo Panorama" "/admin/panorama" \
  "$(destino POST /api/admin/login -c "$TMP/leitura-n.txt" -F email=leitura@demo.strike -F password=demo12345)"
curl -s -b "$TMP/leitura-n.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/panorama" > "$TMP/panorama-leitura.html"
contem "leitura vê o Panorama" "Precisa de você" "$TMP/panorama-leitura.html"
N=$((N + 1)); if grep -q 'href="/admin/influencers/new"' "$TMP/panorama-leitura.html"; then
  FALHA=$((FALHA + 1)); printf 'ERRO %2d  %s\n' "$N" "leitura não vê o botão de novo influenciador"
else
  PASSA=$((PASSA + 1)); printf 'ok   %2d  %s\n' "$N" "leitura não vê o botão de novo influenciador"
fi

echo
echo "RESULTADO: $PASSA de $N verificações passaram, $FALHA falharam."

# No GitHub Actions, cada falha vira uma anotação: aparece na aba Checks do PR
# e pode ser lida pela API, sem precisar baixar o log inteiro.
if [ -n "${GITHUB_ACTIONS:-}" ] && [ "$FALHA" -gt 0 ]; then
  grep '^ERRO' "$TMP/saida.txt" | while IFS= read -r linha; do
    echo "::error title=Suíte E2E::$linha"
  done
fi
[ "$FALHA" -eq 0 ]
