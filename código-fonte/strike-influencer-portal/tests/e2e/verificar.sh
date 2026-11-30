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

confere "login do admin cria o dono e entra" "/admin" \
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
confere "tela de conteúdos da Ana"      200 "$(status GET /dashboard/content -b "$TMP/ana.txt")"
confere "tela de links da Ana"          200 "$(status GET /dashboard/links -b "$TMP/ana.txt")"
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
# parte multipart aninhada e corrompe o formulário inteiro.
inscrever() {
  local email="$1"; shift
  destino POST /api/influencers/apply -F "name=Teste E2E" -F "email=$email" -F "phone=11 91234-5678" \
    -F "cpf=529.982.247-25" -F shirtSize=M -F "addressStreet=Rua A" -F addressNumber=10 \
    -F "addressNeighborhood=Centro" -F "addressCity=São Paulo" -F addressState=SP \
    -F addressZip=01000-000 -F desiredCouponCode=TESTE10 -F aceitePrivacidade=on "$@"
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

echo "== E. Níveis de acesso do admin =="

confere "login do gestor semeado" "/admin" \
  "$(destino POST /api/admin/login -c "$TMP/gestor.txt" -F email=gestor@demo.strike -F password=demo12345)"
confere "login do leitura semeado" "/admin" \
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

echo "== I. Conteúdo vinculado ao modelo (FT-01b) =="

curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard/content" > "$TMP/conteudo.html"
contem "formulário de conteúdo tem o campo Modelo" "name=\"productId\"" "$TMP/conteudo.html"
# id de um produto do catálogo, lido do próprio select (o conteúdo vem no fluxo RSC, com aspas escapadas)
ID_PROD="$(grep -o 'value\\\?":\\\?"[a-z0-9]\{20,\}\\\?"' "$TMP/conteudo.html" | head -1 | grep -o '[a-z0-9]\{20,\}')"
[ -z "$ID_PROD" ] && ID_PROD="$(grep -o 'value="[a-z0-9]\{20,\}"' "$TMP/conteudo.html" | head -1 | cut -d'"' -f2)"
N=$((N + 1)); if [ -n "$ID_PROD" ]; then
  PASSA=$((PASSA + 1)); echo "ok   $N  catálogo listado no select de modelo"
else
  FALHA=$((FALHA + 1)); echo "ERRO $N  nenhum produto no select de modelo"
fi

HOJE="$(date +%Y-%m-%d)"
confere "registrar conteúdo com modelo" "/dashboard/content?ok=conteudo-registrado" \
  "$(destino POST /api/dashboard/content -b "$TMP/ana.txt" -F type=REEL -F network=INSTAGRAM -F "publishedAt=$HOJE" -F "productId=$ID_PROD" -F note=reel-com-modelo-e2e)"
confere "registrar conteúdo sem modelo continua funcionando" "/dashboard/content?ok=conteudo-registrado" \
  "$(destino POST /api/dashboard/content -b "$TMP/ana.txt" -F type=POST -F network=TIKTOK -F "publishedAt=$HOJE" -F note=post-sem-modelo-e2e)"
confere "modelo inexistente é recusado" "/dashboard/content?error=invalid" \
  "$(destino POST /api/dashboard/content -b "$TMP/ana.txt" -F type=POST -F network=INSTAGRAM -F "publishedAt=$HOJE" -F productId=naoexiste123456789012)"

curl -s -b "$TMP/ana.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/dashboard/content" > "$TMP/conteudo2.html"
contem "conteúdo sem modelo aparece como 'Sem modelo informado'" "Sem modelo informado" "$TMP/conteudo2.html"
curl -s -b "$TMP/admin.txt" -H "X-Forwarded-For: $(ip_novo)" "$BASE/admin/content?status=all" > "$TMP/conteudo-admin.html"
contem "tela de conferência tem a coluna Modelo" ">Modelo<" "$TMP/conteudo-admin.html"
contem "tela de conferência lista o reel registrado" "reel-com-modelo-e2e" "$TMP/conteudo-admin.html"
# 7 conteúdos semeados sem modelo + o post sem modelo = 8 "Sem modelo informado"; o reel tem modelo.
# Com loading.tsx cada texto sai duas vezes (HTML inicial + fluxo RSC): 8 × 2 = 16.
SEM_MODELO="$(grep -o "Sem modelo informado" "$TMP/conteudo-admin.html" | wc -l | tr -d ' ')"
confere "só o reel com modelo foge do 'Sem modelo informado' (8 de 9, ×2 pelo fluxo RSC)" 16 "$SEM_MODELO"
confere "página inválida no painel do influenciador" 200 "$(status GET "/dashboard?page=abc" -b "$TMP/ana.txt")"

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
