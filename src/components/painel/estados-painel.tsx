"use client";

import { useState } from "react";
import Link from "next/link";
import { TelaDeAviso } from "@/components/cardapio/estados";
import { Button } from "@/components/ui/button";
import { entrarNaDemonstracao, MENSAGEM_DA_FALHA } from "@/lib/demonstracao/entrar";
import { clienteDoNavegador } from "@/lib/supabase/navegador";

/** Cabeçalho enquanto a sessão é conferida: a marca, sem navegação. */
export function CabecalhoCarregando() {
  return (
    <div className="border-b border-border">
      <div className="mx-auto flex min-h-16 max-w-[100rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <p translate="no" className="titulo-letreiro text-xl text-creme sm:text-2xl">
          Brasa <span className="acento-serifa text-brasa">&amp;</span> Fumaça
        </p>
        <span aria-hidden className="h-9 w-24 animate-pulse rounded-full bg-carvao-3" />
      </div>
      <p className="sr-only" role="status">
        Abrindo o painel…
      </p>
    </div>
  );
}

/** Esqueleto das colunas do quadro. */
export function QuadroCarregando() {
  return (
    <div aria-hidden className="grid gap-5 md:grid-cols-3">
      {[0, 1, 2].map((coluna) => (
        <div key={coluna} className={coluna > 0 ? "hidden md:block" : undefined}>
          <div className="h-7 w-32 animate-pulse rounded-full bg-carvao-3" />
          <div className="mt-4 space-y-4">
            {[0, 1].map((cartao) => (
              <div key={cartao} className="h-48 animate-pulse rounded-2xl bg-carvao-2" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PainelSemAcesso({ onSair }: { onSair: () => void }) {
  return (
    <TelaDeAviso
      titulo="Esta conta não tem acesso a nenhuma loja"
      acao={
        <Button size="lg" onClick={onSair}>
          Sair e entrar com outra conta
        </Button>
      }
    >
      <p>Confira o e-mail usado para entrar. Se o problema continuar, fale com quem cuida do sistema.</p>
    </TelaDeAviso>
  );
}

export function PainelComFalha({ onTentarDeNovo }: { onTentarDeNovo: () => void }) {
  return (
    <TelaDeAviso
      titulo="Não foi possível abrir o painel"
      acao={
        <Button size="lg" onClick={onTentarDeNovo}>
          Tentar de novo
        </Button>
      }
    >
      <p>Confira a internet e tente de novo.</p>
    </TelaDeAviso>
  );
}

/** Loja de teste vencida (DEMO-05): "Criar outra" troca por uma loja nova, ali mesmo. */
export function LojaDeTesteVencida({ onCriada }: { onCriada: () => void }) {
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criarOutra() {
    if (criando) return;
    setCriando(true);
    const resultado = await entrarNaDemonstracao(clienteDoNavegador(), true);
    setCriando(false);
    if (resultado.ok) onCriada();
    else setErro(MENSAGEM_DA_FALHA[resultado.erro].texto);
  }

  return (
    <TelaDeAviso
      titulo="Esta loja de teste expirou"
      acao={
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <Button size="lg" onClick={criarOutra} aria-disabled={criando}>
            {criando ? "Criando…" : "Criar outra"}
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/">Voltar ao início</Link>
          </Button>
        </div>
      }
    >
      <p>As lojas de teste ficam disponíveis por 24 horas. A nova começa de novo, com os pedidos de exemplo.</p>
      <p role="alert" className="mt-3 font-medium text-destructive empty:hidden">
        {erro}
      </p>
    </TelaDeAviso>
  );
}
