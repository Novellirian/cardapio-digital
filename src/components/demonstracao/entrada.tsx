"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { TelaDeAviso } from "@/components/cardapio/estados";
import { Button } from "@/components/ui/button";
import { entrarNaDemonstracao, MENSAGEM_DA_FALHA, type FalhaNaEntrada } from "@/lib/demonstracao/entrar";
import { clienteDoNavegador } from "@/lib/supabase/navegador";

type Estado = { tipo: "preparando" } | { tipo: "falha"; erro: FalhaNaEntrada };

/** Prepara a loja de teste e leva ao painel; mostra o motivo quando não dá (DEMO-05, DEMO-10). */
export function EntradaNaDemonstracao() {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>({ tipo: "preparando" });
  const [tentativa, setTentativa] = useState<{ numero: number; criarOutra: boolean }>({ numero: 0, criarOutra: false });

  useEffect(() => {
    let ativo = true;
    void entrarNaDemonstracao(clienteDoNavegador(), tentativa.criarOutra).then((resultado) => {
      if (!ativo) return;
      if (resultado.ok) router.replace("/painel");
      else setEstado({ tipo: "falha", erro: resultado.erro });
    });
    return () => {
      ativo = false;
    };
  }, [router, tentativa]);

  function tentarDeNovo(criarOutra: boolean) {
    setEstado({ tipo: "preparando" });
    setTentativa((t) => ({ numero: t.numero + 1, criarOutra }));
  }

  if (estado.tipo === "preparando") {
    return (
      <TelaDeAviso titulo="Preparando sua loja de teste">
        <p role="status" className="flex flex-col items-center gap-4">
          <LoaderCircle aria-hidden className="size-8 text-brasa motion-safe:animate-spin" />
          <span>
            Uma cópia da Brasa &amp; Fumaça só sua, com o cardápio, as mesas e alguns pedidos de exemplo. Ela fica guardada
            neste navegador por 24 horas.
          </span>
        </p>
      </TelaDeAviso>
    );
  }

  const { titulo, texto } = MENSAGEM_DA_FALHA[estado.erro];
  const expirada = estado.erro === "loja_expirada";
  return (
    <TelaDeAviso
      titulo={titulo}
      acao={
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          {estado.erro === "sem_demonstracao" ? null : (
            <Button size="lg" onClick={() => tentarDeNovo(expirada)}>
              {expirada ? "Criar outra" : "Tentar de novo"}
            </Button>
          )}
          <Button asChild size="lg" variant="ghost">
            <Link href="/">Voltar ao início</Link>
          </Button>
        </div>
      }
    >
      <p role="alert">{texto}</p>
    </TelaDeAviso>
  );
}
