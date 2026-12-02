import Image from "next/image";
import Link from "next/link";

/** As três portas do portal; a primeira (influenciador) em destaque âmbar. */
const ENTRADAS = [
  {
    href: "/login",
    titulo: "Sou influenciador",
    texto: "Veja suas vendas, sua comissão do mês e o seu cupom.",
    destaque: true,
  },
  {
    href: "/inscricao",
    titulo: "Quero ser influenciador",
    texto: "Inscreva-se para divulgar a Strike com um cupom seu.",
    destaque: false,
  },
  {
    href: "/admin/login",
    titulo: "Sou da equipe Strike",
    texto: "Influenciadores, vendas, comissões e prospecção.",
    destaque: false,
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-wrap">
      <section className="flex min-w-0 flex-[1_1_520px] flex-col justify-between gap-10 bg-strike-night p-8 text-strike-white sm:p-14">
        <Image src="/strike-logo.png" alt="Strike" width={544} height={220} className="h-7 w-auto self-start" priority />
        <div className="flex flex-col gap-4">
          <span className="text-sm font-bold uppercase tracking-[0.16em] text-strike-yellow">Portal de influenciadores</span>
          <p className="text-[clamp(2.5rem,5.6vw,5.25rem)] font-extrabold uppercase leading-[0.9] tracking-tight">
            For real
            <br />
            lifters.
          </p>
        </div>
        <span className="text-sm text-white/50">strikeco.com.br</span>
      </section>

      <section id="main-content" className="flex min-w-0 flex-[1_1_440px] items-center justify-center px-5 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <h1 className="mb-6 text-4xl font-extrabold uppercase leading-none tracking-tight">Como você quer entrar?</h1>
          <nav aria-label="Entradas do portal" className="flex flex-col gap-3">
            {ENTRADAS.map((entrada) => (
              <Link
                key={entrada.href}
                href={entrada.href}
                className={`group flex min-h-20 items-center justify-between gap-4 rounded-[10px] border-[1.5px] px-5 py-4 transition-colors ${
                  entrada.destaque
                    ? "border-strike-yellow bg-strike-yellow text-strike-night hover:brightness-105"
                    : "border-strike-border bg-strike-white text-strike-black hover:border-strike-black"
                }`}
              >
                <span className="flex flex-col gap-1">
                  <span className="text-lg font-extrabold uppercase tracking-wide">{entrada.titulo}</span>
                  <span className={`text-sm ${entrada.destaque ? "text-strike-night/80" : "text-strike-muted"}`}>
                    {entrada.texto}
                  </span>
                </span>
                <span aria-hidden="true" className="text-2xl font-extrabold transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
