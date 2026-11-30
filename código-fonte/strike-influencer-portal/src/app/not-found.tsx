import Link from "next/link";
import { Button, Card, Wordmark } from "@/components/ui";

/** 404 do app inteiro: também cobre ids inexistentes via notFound() nas páginas [id]. */
export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card className="text-center">
        <Wordmark className="mb-6" />
        <h1 className="mb-2 text-2xl font-bold">Página não encontrada</h1>
        <p className="mb-6 text-sm text-strike-muted">
          O endereço pode estar errado ou o registro pode ter sido removido.
        </p>
        <Link href="/">
          <Button type="button">Ir para o início</Button>
        </Link>
      </Card>
    </div>
  );
}
