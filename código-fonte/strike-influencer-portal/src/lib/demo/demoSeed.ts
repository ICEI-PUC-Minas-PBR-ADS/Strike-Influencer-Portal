import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { isDemoMode, semeaduraDemoPermitida } from "@/lib/demo/demoMode";
import { EXCLUDED_FROM_REVENUE_STATUSES } from "@/lib/orders/orderStatus";
import {
  formatDateKeyBrazil,
  getCurrentMonthKeyBrazil,
  getMonthRangeBrazil,
  getRecentMonthOptionsBrazil,
  parseDateKeyBrazil,
} from "@/lib/dates/dateRanges";

/**
 * Dados fictícios para demonstrar o portal sem as integrações. Só roda em modo
 * demonstração: com a Yampi configurada, o banco tem dados reais e esta função
 * se recusa a tocar nele.
 *
 * Apaga tudo e recria do zero, com datas relativas a hoje para os painéis
 * ficarem sempre com movimento recente. Todos os influenciadores entram com a
 * senha DEMO_PASSWORD.
 */
export const DEMO_PASSWORD = "demo12345";

const DIA_MS = 24 * 60 * 60 * 1000;

/** Gerador determinístico: a mesma semente produz sempre os mesmos dados. */
function criarSorteio(semente: number) {
  let estado = semente >>> 0;
  return {
    proximo(): number {
      estado = (estado * 1664525 + 1013904223) >>> 0;
      return estado / 0x100000000;
    },
    entre(min: number, max: number): number {
      return min + Math.floor(this.proximo() * (max - min + 1));
    },
    escolha<T>(itens: readonly T[]): T {
      return itens[Math.floor(this.proximo() * itens.length)];
    },
  };
}

function diasAtras(dias: number, hora = 12): Date {
  const d = new Date(Date.now() - dias * DIA_MS);
  d.setUTCHours(hora, 0, 0, 0);
  return d;
}

const LOJA = "https://loja-strike.exemplo.com.br/products";

const PRODUTOS = [
  { handle: "camiseta-strike-classic", title: "Camiseta Strike Classic", preco: 89.9, custo: 32 },
  { handle: "moletom-strike-oversized", title: "Moletom Strike Oversized", preco: 199.9, custo: 78 },
  { handle: "bone-strike-logo", title: "Boné Strike Logo", preco: 69.9, custo: 22 },
  { handle: "calca-cargo-strike", title: "Calça Cargo Strike", preco: 179.9, custo: 70 },
  { handle: "jaqueta-corta-vento-strike", title: "Jaqueta Corta-vento Strike", preco: 249.9, custo: 95 },
  { handle: "kit-meias-strike", title: "Kit 3 Meias Strike", preco: 39.9, custo: 12 },
] as const;

const INFLUENCIADORES = [
  {
    chave: "ana",
    name: "Ana Souza",
    email: "ana@demo.strike",
    cupom: { code: "ANA10", discountType: "percentage", discountValue: 10 },
    pedidos: 22,
    phone: "(11) 98888-0001",
    shirtSize: "M",
    addressCity: "São Paulo",
    addressState: "SP",
  },
  {
    chave: "bruno",
    name: "Bruno Lima",
    email: "bruno@demo.strike",
    cupom: { code: "BRUNO15", discountType: "percentage", discountValue: 15 },
    pedidos: 14,
    phone: "(21) 97777-0002",
    shirtSize: "G",
    addressCity: "Rio de Janeiro",
    addressState: "RJ",
  },
  {
    chave: "carla",
    name: "Carla Mendes",
    email: "carla@demo.strike",
    cupom: { code: "CARLA20", discountType: "fixed", discountValue: 20 },
    pedidos: 9,
    phone: "(31) 96666-0003",
    shirtSize: "P",
    addressCity: "Belo Horizonte",
    addressState: "MG",
  },
  {
    chave: "diego",
    name: "Diego Rocha",
    email: "diego@demo.strike",
    cupom: { code: "DIEGO10", discountType: "percentage", discountValue: 10 },
    pedidos: 4,
    status: "INACTIVE" as const,
    phone: "(41) 95555-0004",
    shirtSize: "GG",
    addressCity: "Curitiba",
    addressState: "PR",
  },
] as const;

/** Um administrador por nível, todos com a senha de demonstração. */
const ADMINS_DEMO = [
  { name: "Marina Strike", email: "admin@demo.strike", role: "OWNER" },
  { name: "Gabriel Gestor", email: "gestor@demo.strike", role: "MANAGER" },
  { name: "Lívia Leitura", email: "leitura@demo.strike", role: "VIEWER" },
] as const;

const STATUS_PEDIDO = [
  "paid",
  "paid",
  "paid",
  "delivered",
  "delivered",
  "on_carriage",
  "invoiced",
  "cancelled",
  "waiting_payment",
] as const;

export interface ResumoSemeadura {
  influenciadores: number;
  produtos: number;
  pedidos: number;
  envios: number;
  links: number;
  cliques: number;
  conteudos: number;
  videos: number;
  candidatos: number;
}

async function limparTudo() {
  await prisma.prospect.deleteMany();
  await prisma.influencerGoal.deleteMany();
  await prisma.goalDefault.deleteMany();
  // Ordem respeita as chaves estrangeiras que não têm cascade.
  await prisma.clickEvent.deleteMany();
  await prisma.utmLink.deleteMany();
  await prisma.contentPost.deleteMany();
  await prisma.shipmentItem.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.commissionPayment.deleteMany();
  await prisma.loginToken.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.influencer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.tutorialVideo.deleteMany();
  await prisma.adminAuditLog.deleteMany();
}

export async function semearDadosDemo(): Promise<ResumoSemeadura> {
  if (!isDemoMode()) {
    throw new Error("A semeadura só roda em modo demonstração (sem credenciais da Yampi).");
  }
  if (!semeaduraDemoPermitida()) {
    throw new Error("A semeadura está bloqueada neste ambiente (BLOQUEAR_SEMEADURA_DEMO=true).");
  }

  const sorteio = criarSorteio(20260928);
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  await limparTudo();

  // Administradores de exemplo, um por nível. Quem está logado não é apagado:
  // só estes três são criados ou atualizados pelo e-mail.
  for (const adm of ADMINS_DEMO) {
    await prisma.adminUser.upsert({
      where: { email: adm.email },
      create: { name: adm.name, email: adm.email, role: adm.role, passwordHash },
      update: { name: adm.name, role: adm.role, active: true, passwordHash },
    });
  }

  // Produtos
  const produtos = await Promise.all(
    PRODUTOS.map((p, i) =>
      prisma.product.create({
        data: {
          shopifyGid: `gid://shopify/Product/demo-${i + 1}`,
          handle: p.handle,
          title: p.title,
          onlineStoreUrl: `${LOJA}/${p.handle}`,
          costPerItem: p.custo,
          syncedAt: diasAtras(1),
        },
      }),
    ),
  );
  const produtoPorHandle = new Map(produtos.map((p) => [p.handle, p]));
  const produto = (handle: (typeof PRODUTOS)[number]["handle"]) => produtoPorHandle.get(handle)!;

  // Coleções
  const [colecaoVerao, colecaoDrop] = await Promise.all([
    prisma.collection.create({ data: { name: "Coleção Verão 26" } }),
    prisma.collection.create({ data: { name: "Drop de Setembro" } }),
  ]);

  // Influenciadores ativos/inativos com cupom e senha
  const influenciadores = new Map<string, { id: string; couponId: string }>();
  for (const inf of INFLUENCIADORES) {
    const criado = await prisma.influencer.create({
      data: {
        name: inf.name,
        email: inf.email,
        passwordHash,
        status: "status" in inf ? inf.status : "ACTIVE",
        phone: inf.phone,
        shirtSize: inf.shirtSize,
        addressCity: inf.addressCity,
        addressState: inf.addressState,
        createdAt: diasAtras(100),
        coupon: {
          create: {
            yampiPromoId: `demo-${inf.cupom.code}`,
            code: inf.cupom.code,
            discountType: inf.cupom.discountType,
            discountValue: inf.cupom.discountValue,
            active: !("status" in inf),
          },
        },
      },
      include: { coupon: true },
    });
    influenciadores.set(inf.chave, { id: criado.id, couponId: criado.coupon!.id });
  }

  // Uma inscrição pendente, para mostrar a fila de aprovação
  await prisma.influencer.create({
    data: {
      name: "Eduarda Pires",
      email: "eduarda@demo.strike",
      status: "PENDING",
      phone: "(51) 94444-0005",
      cpf: "000.000.000-00",
      shirtSize: "M",
      addressStreet: "Rua das Flores",
      addressNumber: "120",
      addressNeighborhood: "Centro",
      addressCity: "Porto Alegre",
      addressState: "RS",
      addressZip: "90000-000",
      desiredCouponCode: "EDU10",
      createdAt: diasAtras(2),
    },
  });

  // Pedidos: espalhados pelos últimos 90 dias, com alguns cancelados/aguardando
  let totalPedidos = 0;
  let numeroPedido = 1000;
  for (const inf of INFLUENCIADORES) {
    const { couponId } = influenciadores.get(inf.chave)!;
    const diasMax = "status" in inf ? 90 : 90;
    const diasMin = "status" in inf ? 60 : 0; // o inativo só vendeu no passado
    for (let i = 0; i < inf.pedidos; i++) {
      const itens = sorteio.entre(1, 3);
      let valorProdutos = 0;
      const rawItems: { title: string; quantity: number; price: number }[] = [];
      for (let j = 0; j < itens; j++) {
        const p = sorteio.escolha(PRODUTOS);
        const qtd = sorteio.entre(1, 2);
        valorProdutos += p.preco * qtd;
        rawItems.push({ title: p.title, quantity: qtd, price: p.preco });
      }
      const desconto =
        inf.cupom.discountType === "percentage"
          ? (valorProdutos * inf.cupom.discountValue) / 100
          : inf.cupom.discountValue;
      const frete = sorteio.escolha([0, 14.9, 19.9, 24.9]);
      const valorTotal = Math.max(0, valorProdutos - desconto) + frete;
      await prisma.order.create({
        data: {
          yampiOrderId: `demo-${numeroPedido++}`,
          couponId,
          status: sorteio.escolha(STATUS_PEDIDO),
          valueProducts: Number(valorProdutos.toFixed(2)),
          valueDiscount: Number(desconto.toFixed(2)),
          valueTotal: Number(valorTotal.toFixed(2)),
          orderedAt: diasAtras(sorteio.entre(diasMin, diasMax), sorteio.entre(9, 22)),
          rawItems,
        },
      });
      totalPedidos++;
    }
  }

  // Comissão do mês passado da Ana já paga
  const mesPassado = new Date(Date.now() - 30 * DIA_MS);
  const chaveMesPassado = `${mesPassado.getUTCFullYear()}-${String(mesPassado.getUTCMonth() + 1).padStart(2, "0")}`;
  await prisma.commissionPayment.create({
    data: {
      influencerId: influenciadores.get("ana")!.id,
      month: chaveMesPassado,
      paid: true,
      paidAt: diasAtras(3),
    },
  });

  // Um pedido pago da Ana no mês já pago foi estornado ONTEM, depois do
  // pagamento: a tela de comissões mostra o aviso "estorno após pagamento".
  // Altera um pedido existente (não cria) para manter o total de pedidos.
  const { start: inicioMesPassado, end: fimMesPassado } = getMonthRangeBrazil(chaveMesPassado);
  const pedidoEstornado = await prisma.order.findFirst({
    where: {
      couponId: influenciadores.get("ana")!.couponId,
      orderedAt: { gte: inicioMesPassado, lt: fimMesPassado },
      status: { notIn: EXCLUDED_FROM_REVENUE_STATUSES },
    },
    orderBy: { yampiOrderId: "asc" },
  });
  if (pedidoEstornado) {
    await prisma.order.update({
      where: { id: pedidoEstornado.id },
      data: { status: "refunded", reversedAt: diasAtras(1) },
    });
  }

  // Envios de produtos (o investimento do ROI)
  const envios = [
    {
      chave: "ana",
      dias: 28,
      colecao: colecaoVerao.id,
      frete: 25,
      itens: [
        ["camiseta-strike-classic", 2],
        ["bone-strike-logo", 1],
      ],
      returnNote: "Fez 3 stories e 1 reel na primeira semana. Bom engajamento nos comentários.",
    },
    {
      chave: "bruno",
      dias: 21,
      colecao: colecaoDrop.id,
      frete: 30,
      itens: [
        ["moletom-strike-oversized", 1],
        ["calca-cargo-strike", 1],
      ],
      returnNote: null,
    },
    {
      chave: "carla",
      dias: 12,
      colecao: colecaoDrop.id,
      frete: 28,
      itens: [["jaqueta-corta-vento-strike", 1]],
      returnNote: null,
    },
    {
      chave: "ana",
      dias: 55,
      colecao: null,
      frete: 20,
      itens: [
        ["camiseta-strike-classic", 1],
        ["kit-meias-strike", 2],
      ],
      returnNote: "Primeiro envio de teste. Postou 1 story.",
    },
  ] as const;
  const enviosCriados: { id: string; chave: string; dias: number }[] = [];
  for (const envio of envios) {
    const criado = await prisma.shipment.create({
      data: {
        influencerId: influenciadores.get(envio.chave)!.id,
        collectionId: envio.colecao,
        shippedAt: diasAtras(envio.dias, 15),
        shippingFee: envio.frete,
        returnNote: envio.returnNote,
        items: {
          create: envio.itens.map(([handle, quantity]) => ({
            productId: produto(handle).id,
            quantity,
            unitCost: produto(handle).costPerItem!,
          })),
        },
      },
    });
    enviosCriados.push({ id: criado.id, chave: envio.chave, dias: envio.dias });
  }

  // Links curtos com cliques
  let totalLinks = 0;
  let totalCliques = 0;
  const linksPorInfluenciador: Record<string, readonly (typeof PRODUTOS)[number]["handle"][]> = {
    ana: ["camiseta-strike-classic", "bone-strike-logo", "moletom-strike-oversized"],
    bruno: ["moletom-strike-oversized", "calca-cargo-strike"],
    carla: ["jaqueta-corta-vento-strike"],
  };
  for (const inf of INFLUENCIADORES) {
    const handles = linksPorInfluenciador[inf.chave] ?? [];
    for (const handle of handles) {
      const link = await prisma.utmLink.create({
        data: {
          slug: `${inf.chave}-${handle.split("-")[0]}`,
          influencerId: influenciadores.get(inf.chave)!.id,
          productId: produto(handle).id,
          utmSource: inf.cupom.code.toLowerCase(),
          utmMedium: "influencer",
          utmCampaign: handle,
          createdAt: diasAtras(45),
        },
      });
      totalLinks++;
      const cliques = sorteio.entre(15, 70);
      await prisma.clickEvent.createMany({
        data: Array.from({ length: cliques }, () => ({
          utmLinkId: link.id,
          clickedAt: diasAtras(sorteio.entre(0, 44), sorteio.entre(7, 23)),
          referrer: sorteio.escolha(["https://www.instagram.com/", "https://l.instagram.com/", null]),
          userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
        })),
      });
      totalCliques += cliques;
    }
  }

  // Conteúdos publicados (alguns já conferidos, outros aguardando)
  const conteudos = [
    { chave: "ana", envio: 0, type: "REEL", network: "INSTAGRAM", dias: 24, status: "REVIEWED", url: "https://www.instagram.com/reel/demo-ana-1/", note: "Unboxing da camiseta e do boné" },
    { chave: "ana", envio: 0, type: "STORY", network: "INSTAGRAM", dias: 26, status: "REVIEWED", url: null, note: "Sequência de 3 stories com o cupom ANA10" },
    { chave: "ana", envio: 0, type: "POST", network: "INSTAGRAM", dias: 18, status: "PENDING_REVIEW", url: "https://www.instagram.com/p/demo-ana-2/", note: null },
    { chave: "bruno", envio: 1, type: "REEL", network: "TIKTOK", dias: 15, status: "REVIEWED", url: "https://www.tiktok.com/@bruno/video/demo-1", note: "Look completo com moletom e calça" },
    { chave: "bruno", envio: 1, type: "STORY", network: "INSTAGRAM", dias: 9, status: "PENDING_REVIEW", url: null, note: "Story com link do moletom" },
    { chave: "carla", envio: 2, type: "POST", network: "INSTAGRAM", dias: 6, status: "PENDING_REVIEW", url: "https://www.instagram.com/p/demo-carla-1/", note: "Foto com a jaqueta" },
    { chave: "ana", envio: null, type: "REEL", network: "OTHER", dias: 3, status: "PENDING_REVIEW", url: "https://www.youtube.com/shorts/demo-ana-3", note: "Short no YouTube sem envio vinculado" },
  ] as const;
  for (const c of conteudos) {
    await prisma.contentPost.create({
      data: {
        influencerId: influenciadores.get(c.chave)!.id,
        shipmentId: c.envio === null ? null : enviosCriados[c.envio].id,
        type: c.type,
        network: c.network,
        publishedAt: diasAtras(c.dias, 18),
        url: c.url,
        note: c.note,
        status: c.status,
        reviewedAt: c.status === "REVIEWED" ? diasAtras(c.dias - 1, 10) : null,
      },
    });
  }

  // Vídeos tutoriais (os ids são de exemplo; troque pelos vídeos reais da Strike)
  const videos = [
    { title: "Como usar seu cupom e acompanhar as vendas", url: "https://www.youtube.com/watch?v=demo00000001", description: "Passo a passo do painel do influenciador." },
    { title: "Como criar links curtos por produto", url: "https://www.youtube.com/watch?v=demo00000002", description: "Gere um link com UTM para cada produto e veja os cliques." },
    { title: "Boas práticas de conteúdo com a Strike", url: "https://www.youtube.com/watch?v=demo00000003", description: "O que funciona melhor em stories, reels e posts." },
  ];
  for (const [i, v] of videos.entries()) {
    await prisma.tutorialVideo.create({ data: { ...v, order: i + 1 } });
  }

  // Metas: uma padrão de 3 meses atrás e outra, maior, a partir deste mês (mostra
  // a vigência por mês), e um ajuste só de vendas para a Ana.
  const mesAtual = getCurrentMonthKeyBrazil();
  const tresMesesAtras = getRecentMonthOptionsBrazil(4)[3].key;
  await prisma.goalDefault.createMany({
    data: [
      { month: tresMesesAtras, revenueTarget: 1200, contentTarget: 2 },
      { month: mesAtual, revenueTarget: 1500, contentTarget: 3 },
    ],
  });
  await prisma.influencerGoal.create({
    data: { influencerId: influenciadores.get("ana")!.id, month: mesAtual, revenueTarget: 3000, contentTarget: null },
  });

  // Prospecção: candidatos fictícios em todas as etapas (os @ terminam em
  // "_demo" para nenhum link apontar para um perfil real).
  const gestor = await prisma.adminUser.findUnique({ where: { email: "gestor@demo.strike" }, select: { id: true } });
  const dono = await prisma.adminUser.findUnique({ where: { email: "admin@demo.strike" }, select: { id: true } });
  // Próximo contato fica ao meio-dia de Brasília do dia, como quando a equipe escolhe a data no formulário.
  const emDias = (dias: number) => parseDateKeyBrazil(formatDateKeyBrazil(new Date(Date.now() + dias * DIA_MS)));
  const candidatos = [
    { name: "Luiza Prado", handle: "luiza_streetwear_demo", network: "INSTAGRAM", followers: 48_000, engagementRate: 4.2, niche: "moda urbana", city: "São Paulo", state: "SP", fitScore: 5, stage: "NEGOTIATING", owner: gestor, proximo: 1, desde: 5, note: "Pediu proposta com 2 reels por mês." },
    { name: "Rafael Torres", handle: "rafa_skate_demo", network: "TIKTOK", followers: 120_000, engagementRate: 6.8, niche: "skate", city: "Santos", state: "SP", fitScore: 4, stage: "CONTACTED", owner: gestor, proximo: -2, desde: 8, note: "Respondeu o direct; aguardando mídia kit." },
    { name: "Beatriz Nogueira", handle: "bia_fitstyle_demo", network: "INSTAGRAM", followers: 8_500, engagementRate: 7.5, niche: "fitness", city: "Curitiba", state: "PR", fitScore: 3, stage: "IDENTIFIED", owner: dono, proximo: 0, desde: 3, note: null },
    { name: "Théo Martins", handle: "theo_urbano_demo", network: "INSTAGRAM", followers: 310_000, engagementRate: 1.9, niche: "lifestyle", city: "Rio de Janeiro", state: "RJ", fitScore: 4, stage: "IDENTIFIED", owner: null, proximo: 6, desde: 1, note: null },
    { name: "Maju Fernandes", handle: "maju_looks_demo", network: "INSTAGRAM", followers: 22_000, engagementRate: 3.1, niche: "moda", city: "Belo Horizonte", state: "MG", fitScore: 2, stage: "DISCARDED", owner: dono, proximo: null, desde: 12, note: "Exclusividade com outra marca até março." },
    { name: "Caio Ribeiro", handle: "caio_moves_demo", network: "TIKTOK", followers: 65_000, engagementRate: 5.4, niche: "dança", city: "Recife", state: "PE", fitScore: 4, stage: "CLOSED", owner: gestor, proximo: null, desde: 2, note: "Fechado: kit de boas-vindas combinado." },
    { name: "Carla Mendes", handle: "carla_mendes_demo", network: "INSTAGRAM", followers: 35_000, engagementRate: 3.8, niche: "moda", city: "Belo Horizonte", state: "MG", fitScore: 5, stage: "CLOSED", owner: dono, proximo: null, desde: 100, note: "Veio da prospecção e virou influenciadora.", influencer: "carla" },
  ] as const;
  for (const c of candidatos) {
    await prisma.prospect.create({
      data: {
        name: c.name,
        handle: c.handle,
        network: c.network,
        followers: c.followers,
        engagementRate: c.engagementRate,
        niche: c.niche,
        city: c.city,
        state: c.state,
        fitScore: c.fitScore,
        stage: c.stage,
        ownerId: c.owner?.id ?? null,
        nextContactAt: c.proximo === null ? null : emDias(c.proximo),
        note: c.note,
        source: "influencer" in c ? "indicação" : c.network === "TIKTOK" ? "busca no TikTok" : "busca no Instagram",
        createdAt: diasAtras(c.desde + 10),
        stageChangedAt: diasAtras(c.desde),
        influencerId: "influencer" in c ? influenciadores.get(c.influencer)!.id : null,
      },
    });
  }

  return {
    influenciadores: INFLUENCIADORES.length + 1,
    produtos: PRODUTOS.length,
    pedidos: totalPedidos,
    envios: envios.length,
    links: totalLinks,
    cliques: totalCliques,
    conteudos: conteudos.length,
    videos: videos.length,
    candidatos: candidatos.length,
  };
}
