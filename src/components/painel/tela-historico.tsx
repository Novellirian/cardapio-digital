"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { formatarPreco } from "@/lib/dinheiro";
import { carregarContasDoDia, carregarPedidosDoDia, LIMITE_DO_HISTORICO } from "@/lib/painel/consultas";
import { diaNoFuso, horaNoFuso, intervaloDoDia } from "@/lib/painel/mensagens";
import type { ContaFechada, PedidoDoPainel } from "@/lib/painel/tipos";
import { numeroDoPedido } from "@/lib/pedidos/mensagens";
import type { StatusPedido } from "@/lib/pedidos/tipos";
import { cn } from "@/lib/utils";
import { DetalhePedido } from "./detalhe-pedido";
import { usePainel, usePainelAberto } from "./provedor-painel";
import { SeloStatus } from "./selo-status";

type Aba = "pedidos" | "contas";
type FiltroStatus = "todos" | "entregue" | "cancelado" | "andamento";

const STATUS_DO_FILTRO: Record<FiltroStatus, StatusPedido[] | null> = {
  todos: null,
  entregue: ["entregue"],
  cancelado: ["cancelado"],
  andamento: ["recebido", "em_preparo", "pronto"],
};

type Resultado =
  | { chave: string; estado: "ok"; pedidos: PedidoDoPainel[]; contas: ContaFechada[] }
  | { chave: string; estado: "falha" };

/** Histórico de pedidos e de contas fechadas, com filtro por dia e status (PAIN-07). */
export function TelaHistorico() {
  return usePainelAberto() ? <Historico /> : <ListaCarregando />;
}

function ListaCarregando() {
  return (
    <div aria-hidden className="space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-carvao-2" />
      ))}
    </div>
  );
}

function Historico() {
  const { cliente, loja } = usePainel();
  const [dia, setDia] = useState(() => diaNoFuso(new Date(), loja.fuso_horario));
  const [filtro, setFiltro] = useState<FiltroStatus>("todos");
  const [aba, setAba] = useState<Aba>("pedidos");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [aberto, setAberto] = useState<PedidoDoPainel | null>(null);

  const diaValido = /^\d{4}-\d{2}-\d{2}$/.test(dia);
  const chave = `${aba}|${dia}|${aba === "pedidos" ? filtro : ""}|${tentativa}`;
  const carregando = diaValido && resultado?.chave !== chave;

  useEffect(() => {
    if (!diaValido) return;
    let atual = true;
    const intervalo = intervaloDoDia(dia, loja.fuso_horario);
    const leitura =
      aba === "pedidos"
        ? carregarPedidosDoDia(cliente, loja.id, intervalo, STATUS_DO_FILTRO[filtro]).then((pedidos) => ({
            pedidos,
            contas: [] as ContaFechada[],
          }))
        : carregarContasDoDia(cliente, loja.id, intervalo).then((contas) => ({ pedidos: [] as PedidoDoPainel[], contas }));
    leitura
      .then((dados) => atual && setResultado({ chave, estado: "ok", ...dados }))
      .catch(() => atual && setResultado({ chave, estado: "falha" }));
    return () => {
      atual = false;
    };
  }, [aba, chave, cliente, dia, diaValido, filtro, loja.fuso_horario, loja.id]);

  const pronto = !carregando && resultado?.estado === "ok" ? resultado : null;

  return (
    <>
      <h1 className="titulo-letreiro text-5xl text-creme">Histórico</h1>

      <div className="mt-5 flex flex-wrap items-end gap-4">
        <div role="group" aria-label="O que mostrar" className="grid grid-cols-2 gap-1 rounded-full bg-carvao-2 p-1">
          {(
            [
              ["pedidos", "Pedidos"],
              ["contas", "Contas fechadas"],
            ] as const
          ).map(([valor, nome]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={aba === valor}
              onClick={() => setAba(valor)}
              className={cn(
                "min-h-10 rounded-full px-4 text-sm font-semibold whitespace-nowrap",
                aba === valor ? "bg-creme text-carvao" : "text-fumaca hover:text-creme",
              )}
            >
              {nome}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1 text-sm font-semibold text-creme">
          Dia
          <input
            type="date"
            value={dia}
            max={diaNoFuso(new Date(), loja.fuso_horario)}
            onChange={(e) => setDia(e.target.value)}
            className="h-11 rounded-xl border border-border bg-carvao-2 px-3 font-normal text-creme [color-scheme:dark]"
          />
        </label>

        {aba === "pedidos" ? (
          <label className="flex flex-col gap-1 text-sm font-semibold text-creme">
            Status
            <select
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as FiltroStatus)}
              className="h-11 rounded-xl border border-border bg-carvao-2 px-3 font-normal text-creme"
            >
              <option value="todos">Todos</option>
              <option value="entregue">Entregues</option>
              <option value="cancelado">Cancelados</option>
              <option value="andamento">Em andamento</option>
            </select>
          </label>
        ) : null}
      </div>

      <div className="mt-6" aria-busy={carregando}>
        {!diaValido ? (
          <p className="text-fumaca">Escolha um dia.</p>
        ) : carregando ? (
          <ListaCarregando />
        ) : resultado?.estado === "falha" ? (
          <div className="rounded-2xl border border-border bg-carvao-2 px-6 py-10 text-center">
            <p className="font-semibold text-creme">Não foi possível carregar o histórico.</p>
            <Button className="mt-4" onClick={() => setTentativa((t) => t + 1)}>
              Tentar de novo
            </Button>
          </div>
        ) : pronto && aba === "pedidos" ? (
          <ListaDePedidos pedidos={pronto.pedidos} fuso={loja.fuso_horario} onAbrir={setAberto} />
        ) : pronto ? (
          <ListaDeContas contas={pronto.contas} fuso={loja.fuso_horario} />
        ) : null}
      </div>

      <DetalhePedido
        pedido={aberto}
        onFechar={() => {
          // O pedido pode ter mudado no detalhe: a lista é lida de novo.
          if (aberto && aberto.status !== "entregue" && aberto.status !== "cancelado") setTentativa((t) => t + 1);
          setAberto(null);
        }}
      />
    </>
  );
}

function Resumo({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mb-3 text-fumaca">
      {children}
    </p>
  );
}

function AvisoDeLimite({ quantidade }: { quantidade: number }) {
  if (quantidade < LIMITE_DO_HISTORICO) return null;
  return <p className="mt-3 text-sm text-fumaca">Mostrando os {LIMITE_DO_HISTORICO} mais recentes do dia.</p>;
}

function ListaDePedidos({
  pedidos,
  fuso,
  onAbrir,
}: {
  pedidos: PedidoDoPainel[];
  fuso: string;
  onAbrir: (pedido: PedidoDoPainel) => void;
}) {
  if (pedidos.length === 0) return <Resumo>Nenhum pedido neste dia.</Resumo>;
  const validos = pedidos.filter((p) => p.status !== "cancelado");
  const total = validos.reduce((soma, p) => soma + p.total_centavos, 0);

  return (
    <>
      <Resumo>
        {pedidos.length === 1 ? "1 pedido" : `${pedidos.length} pedidos`}
        {validos.length > 0 ? ` · ${formatarPreco(total)} sem contar os cancelados` : ""}
      </Resumo>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-carvao-2">
        {pedidos.map((pedido) => (
          <li key={pedido.id}>
            <button
              type="button"
              onClick={() => onAbrir(pedido)}
              className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-creme/5 sm:grid-cols-[5rem_4rem_1fr_auto_7rem]"
            >
              <span className="font-display text-lg font-bold text-creme tabular-nums">{numeroDoPedido(pedido.numero)}</span>
              <span className="text-sm text-fumaca tabular-nums max-sm:order-last max-sm:col-span-3">
                {horaNoFuso(pedido.criado_em, fuso)} · {pedido.itens.length === 1 ? "1 item" : `${pedido.itens.length} itens`}
                {pedido.cliente_nome ? ` · ${pedido.cliente_nome}` : ""}
              </span>
              <span className="truncate font-semibold text-creme">{pedido.mesa}</span>
              <SeloStatus status={pedido.status} fundo="carvao" className="max-sm:hidden" />
              <span
                className={cn(
                  "text-right text-creme tabular-nums",
                  pedido.status === "cancelado" && "text-fumaca line-through",
                )}
              >
                {formatarPreco(pedido.total_centavos)}
                <SeloStatus status={pedido.status} fundo="carvao" className="ml-2 sm:hidden" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <AvisoDeLimite quantidade={pedidos.length} />
    </>
  );
}

function ListaDeContas({ contas, fuso }: { contas: ContaFechada[]; fuso: string }) {
  if (contas.length === 0) return <Resumo>Nenhuma conta fechada neste dia.</Resumo>;
  const total = contas.reduce((soma, c) => soma + c.total_centavos, 0);

  return (
    <>
      <Resumo>
        {contas.length === 1 ? "1 conta fechada" : `${contas.length} contas fechadas`} · {formatarPreco(total)}
      </Resumo>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-carvao-2">
        {contas.map((conta) => (
          <li key={conta.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
            <span className="min-w-0">
              <span className="font-semibold text-creme">{conta.mesa}</span>
              <span className="block text-sm text-fumaca tabular-nums">
                {horaNoFuso(conta.aberta_em, fuso)} às {horaNoFuso(conta.fechada_em, fuso)} ·{" "}
                {conta.quantidade_pedidos === 1 ? "1 pedido" : `${conta.quantidade_pedidos} pedidos`}
              </span>
            </span>
            <span className="font-display text-2xl font-bold text-creme tabular-nums">
              {formatarPreco(conta.total_centavos)}
            </span>
          </li>
        ))}
      </ul>
      <AvisoDeLimite quantidade={contas.length} />
    </>
  );
}
