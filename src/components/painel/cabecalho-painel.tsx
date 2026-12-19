"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BellOff, FlaskConical, House, LogOut, PauseCircle, WifiOff } from "lucide-react";
import { SeloDemonstrativo } from "@/components/selo-demonstrativo";
import { Button } from "@/components/ui/button";
import { modoDemo } from "@/lib/ambiente";
import { textoDaValidade } from "@/lib/demonstracao/textos";
import type { DadosAtivos } from "@/lib/painel/tipos";
import { useRelogio } from "@/lib/use-relogio";
import { cn } from "@/lib/utils";
import { usePainel } from "./provedor-painel";

/** Barra do painel: navegação, som, conexão e saída (PAIN-02, PAIN-03). */
export function CabecalhoPainel({ dados }: { dados: DadosAtivos }) {
  const { loja, conexao, somAtivo, alternarSom, sair, visitante } = usePainel();
  const caminho = usePathname();
  const agora = useRelogio();
  const recebidos = dados.pedidos.filter((p) => p.status === "recebido").length;
  const chamados = dados.chamados.length;

  const itens = [
    { href: "/painel", nome: "Pedidos", contagem: recebidos, rotulo: recebidos === 1 ? "1 novo" : `${recebidos} novos` },
    {
      href: "/painel/mesas",
      nome: "Mesas",
      contagem: chamados,
      rotulo: chamados === 1 ? "1 chamado" : `${chamados} chamados`,
    },
    { href: "/painel/historico", nome: "Histórico", contagem: 0, rotulo: "" },
    { href: "/painel/cardapio", nome: "Cardápio", contagem: 0, rotulo: "" },
    { href: "/painel/configuracoes", nome: "Configurações", contagem: 0, rotulo: "" },
  ] as const;

  // No celular a navegação rola de lado: mantém a seção atual à vista.
  const navegacao = useRef<HTMLUListElement>(null);
  useEffect(() => {
    navegacao.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }, [caminho]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-carvao/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link href="/painel" className="flex min-h-11 items-center gap-2.5 rounded-lg">
            <span translate="no" className="titulo-letreiro text-xl whitespace-nowrap text-creme sm:text-2xl">
              Brasa <span className="acento-serifa text-brasa">&amp;</span> Fumaça
            </span>
            <span className="rounded-md bg-carvao-3 px-2 py-0.5 text-xs font-bold tracking-widest text-fumaca uppercase">
              Painel
            </span>
          </Link>

          <nav aria-label="Seções do painel" className="order-last -mx-1 w-full xl:order-none xl:mx-0 xl:w-auto">
            <ul
              ref={navegacao}
              className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-full bg-carvao-2 p-1 [&::-webkit-scrollbar]:hidden"
            >
              {itens.map((item) => {
                const atual = item.href === "/painel" ? caminho === "/painel" : caminho.startsWith(item.href);
                return (
                  <li key={item.href} className="shrink-0 max-xl:flex-1">
                    <Link
                      href={item.href}
                      aria-current={atual ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                        atual ? "bg-creme text-carvao" : "text-fumaca hover:bg-creme/8 hover:text-creme",
                      )}
                    >
                      {item.nome}
                      {item.contagem > 0 ? (
                        <span
                          className={cn(
                            "min-w-6 rounded-full px-1.5 text-center text-xs leading-6 font-bold tabular-nums",
                            atual ? "bg-carvao text-creme" : "bg-brasa text-primary-foreground",
                          )}
                        >
                          <span aria-hidden>{item.contagem}</span>
                          <span className="sr-only">, {item.rotulo}</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <SeloDemonstrativo className="hidden lg:inline-flex" />
            <Button
              variant="ghost"
              size="icon"
              onClick={alternarSom}
              aria-pressed={somAtivo}
              title={somAtivo ? "Desligar o som de novos pedidos" : "Ativar som de novos pedidos"}
            >
              {somAtivo ? <Bell aria-hidden className="text-ambar" /> : <BellOff aria-hidden className="text-fumaca" />}
              <span className="sr-only">Som de novos pedidos</span>
            </Button>
            {visitante ? (
              // Sair apagaria o acesso do visitante à loja de teste: ela continua guardada neste navegador.
              <Button asChild variant="ghost" className="px-3 sm:px-4">
                <Link href="/" title="Sua loja de teste continua guardada neste navegador">
                  <House aria-hidden />
                  <span className="max-sm:sr-only">Início</span>
                </Link>
              </Button>
            ) : (
              <Button variant="ghost" onClick={sair} className="px-3 sm:px-4">
                <LogOut aria-hidden />
                <span className="max-sm:sr-only">Sair</span>
              </Button>
            )}
          </div>
        </div>

        {conexao === "sem_conexao" ? (
          <p role="alert" className="flex items-center justify-center gap-2 bg-[#5c1d14] px-4 py-2 text-sm font-semibold text-creme">
            <WifiOff aria-hidden className="size-4" />
            Sem conexão. Tentando reconectar…
          </p>
        ) : null}
      </header>

      <aside aria-label="Avisos do painel" className="mx-auto max-w-[100rem] space-y-2 px-4 pt-4 empty:hidden sm:px-6 lg:px-8">
        {loja.tipo === "teste" && loja.expira_em ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fumaca">
            <SeloDemonstrativo className="lg:hidden" />
            <span className="inline-flex items-center gap-2">
              <FlaskConical aria-hidden className="size-4 shrink-0 text-ambar" />
              <span>
                <strong className="font-semibold text-creme">Loja de teste só sua</strong>, disponível até{" "}
                {textoDaValidade(loja.expira_em, new Date(agora || Date.parse(loja.expira_em)), loja.fuso_horario)}.
              </span>
            </span>
          </div>
        ) : modoDemo ? (
          <SeloDemonstrativo className="lg:hidden" />
        ) : null}
        {somAtivo ? null : (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-ambar/30 bg-[#241b10] px-4 py-2.5">
            <p className="flex items-center gap-2 text-sm text-creme">
              <BellOff aria-hidden className="size-4 shrink-0 text-ambar" />
              O navegador só toca o aviso de pedido novo depois que você permitir.
            </p>
            <Button size="sm" onClick={alternarSom}>
              <Bell aria-hidden />
              Ativar som de novos pedidos
            </Button>
          </div>
        )}
        {loja.pedidos_pausados ? (
          <p className="flex items-center gap-2 rounded-2xl border border-border bg-carvao-2 px-4 py-2.5 text-sm text-creme">
            <PauseCircle aria-hidden className="size-4 shrink-0 text-ambar" />
            Pedidos pausados: o cardápio não está aceitando pedidos novos.
          </p>
        ) : null}
      </aside>
    </>
  );
}
