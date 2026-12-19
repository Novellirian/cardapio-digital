"use client";

import { useRef, useState, type MouseEvent } from "react";
import { AlertDialog } from "radix-ui";
import Link from "next/link";
import { Clock3, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatarPreco } from "@/lib/dinheiro";
import { fecharConta } from "@/lib/painel/consultas";
import {
  contaEstaLonga,
  mensagemDoFechamento,
  motivoParaNaoFechar,
  NOME_DA_SITUACAO,
  situacaoDaMesa,
  textoDoChamado,
  type SituacaoDaMesa,
} from "@/lib/painel/mensagens";
import type { ChamadoDoPainel, ContaAberta, MesaDoPainel } from "@/lib/painel/tipos";
import { numeroDoPedido, textoDoPagamento, textoHaQuanto } from "@/lib/pedidos/mensagens";
import { useRelogio } from "@/lib/use-relogio";
import { cn } from "@/lib/utils";
import { FaixaChamados, BotaoAtendido } from "./faixa-chamados";
import { usePainel, usePainelAberto } from "./provedor-painel";
import { FalhaAoCarregar } from "./quadro-pedidos";
import { SeloStatus } from "./selo-status";

const ESTILO_DA_SITUACAO: Record<SituacaoDaMesa, { cartao: string; selo: string }> = {
  livre: { cartao: "border-border bg-carvao-2/50", selo: "bg-carvao-3 text-fumaca" },
  ocupada: { cartao: "border-border bg-carvao-2", selo: "bg-creme text-carvao" },
  garcom: { cartao: "border-ambar/55 bg-[#241b10]", selo: "bg-ambar text-carvao" },
  conta: { cartao: "border-brasa/60 bg-[#26160e]", selo: "bg-brasa text-primary-foreground" },
};

/** Situação de cada mesa, conta aberta e fechamento (PAIN-05, CONTA-05, CONTA-08). */
export function TelaMesas() {
  return usePainelAberto() ? <Mesas /> : <MesasCarregando />;
}

function MesasCarregando() {
  return (
    <div aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-56 animate-pulse rounded-3xl bg-carvao-2" />
      ))}
    </div>
  );
}

function Mesas() {
  const { dados, falhou, recarregar } = usePainel();
  const agora = useRelogio();
  const titulos = useRef<Record<string, HTMLHeadingElement | null>>({});

  if (!dados) return falhou ? <FalhaAoCarregar onTentarDeNovo={recarregar} /> : <MesasCarregando />;

  const situacoes = dados.mesas.map((mesa) => situacaoDaMesa(mesa, dados.chamados));
  const contar = (s: SituacaoDaMesa) => situacoes.filter((x) => x === s).length;
  const ocupadas = dados.mesas.filter((m) => m.conta).length;
  // Chamado de garçom de uma mesa sem conta também aparece na faixa do alto.
  const chamadosSemMesa = dados.chamados.filter((c) => !dados.mesas.some((m) => m.id === c.mesa_id));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="titulo-letreiro text-5xl text-creme">Mesas</h1>
        <p className="mr-auto text-fumaca">
          {ocupadas === 1 ? "1 ocupada" : `${ocupadas} ocupadas`} · {contar("livre")}{" "}
          {contar("livre") === 1 ? "livre" : "livres"}
          {contar("conta") > 0 ? ` · ${contar("conta")} ${contar("conta") === 1 ? "pediu" : "pediram"} a conta` : ""}
        </p>
        <Button asChild variant="outline">
          <Link href="/painel/mesas/cadastro">
            <QrCode aria-hidden />
            Cadastro e QR codes
          </Link>
        </Button>
      </div>

      <FaixaChamados chamados={chamadosSemMesa} agora={agora} />

      {dados.mesas.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-fumaca">
          Nenhuma mesa ativa.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {dados.mesas.map((mesa, i) => (
            <li key={mesa.id}>
              <CartaoMesa
                mesa={mesa}
                situacao={situacoes[i]}
                chamados={dados.chamados.filter((c) => c.mesa_id === mesa.id)}
                agora={agora}
                titulo={(elemento) => {
                  titulos.current[mesa.id] = elemento;
                }}
                onFechada={() => titulos.current[mesa.id]?.focus()}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CartaoMesa({
  mesa,
  situacao,
  chamados,
  agora,
  titulo,
  onFechada,
}: {
  mesa: MesaDoPainel;
  situacao: SituacaoDaMesa;
  chamados: ChamadoDoPainel[];
  agora: number;
  titulo: (elemento: HTMLHeadingElement | null) => void;
  onFechada: () => void;
}) {
  const estilo = ESTILO_DA_SITUACAO[situacao];
  const longa = mesa.conta && agora > 0 && contaEstaLonga(mesa.conta, agora);
  const pedidoDeConta = chamados.find((c) => c.tipo === "conta");
  const idTitulo = `mesa-${mesa.id}`;

  return (
    <article aria-labelledby={idTitulo} className={cn("flex h-full flex-col rounded-3xl border p-5", estilo.cartao)}>
      <header className="flex items-start justify-between gap-3">
        <h2 id={idTitulo} ref={titulo} tabIndex={-1} className="titulo-letreiro text-4xl text-creme outline-none">
          {mesa.nome}
        </h2>
        <span className={cn("mt-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap", estilo.selo)}>
          {NOME_DA_SITUACAO[situacao]}
        </span>
      </header>

      {chamados.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {chamados.map((chamado) => (
            <li key={chamado.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-creme">
                {textoDoChamado(chamado)}
                <span className="text-fumaca"> · {textoHaQuanto(agora > 0 ? agora - Date.parse(chamado.criado_em) : 0)}</span>
              </span>
              {chamado.tipo === "garcom" ? <BotaoAtendido chamado={chamado} /> : null}
            </li>
          ))}
        </ul>
      ) : null}

      {mesa.conta ? (
        <div className="mt-auto pt-5">
          <p className={cn("flex items-center gap-1.5 text-sm", longa ? "font-semibold text-ambar" : "text-fumaca")}>
            <Clock3 aria-hidden className="size-4 shrink-0" />
            Conta aberta {textoHaQuanto(agora > 0 ? agora - Date.parse(mesa.conta.aberta_em) : 0)}
          </p>
          {longa ? (
            <p className="mt-1 text-sm text-ambar">Aberta há mais de 3 horas: confira se a mesa ainda está ocupada.</p>
          ) : null}
          <p className="mt-3 flex items-baseline justify-between gap-3">
            <span className="text-sm text-fumaca">
              {mesa.conta.pedidos.length === 1 ? "1 pedido" : `${mesa.conta.pedidos.length} pedidos`}
            </span>
            <span className="font-display text-3xl font-bold text-creme tabular-nums">
              {formatarPreco(mesa.conta.total_centavos)}
            </span>
          </p>
          <FecharConta mesa={mesa.nome} conta={mesa.conta} pedidoDeConta={pedidoDeConta} onFechada={onFechada} />
        </div>
      ) : (
        <p className="mt-auto pt-5 text-sm text-fumaca">Sem conta aberta.</p>
      )}
    </article>
  );
}

function FecharConta({
  mesa,
  conta,
  pedidoDeConta,
  onFechada,
}: {
  mesa: string;
  conta: ContaAberta;
  pedidoDeConta: ChamadoDoPainel | undefined;
  onFechada: () => void;
}) {
  const { cliente, recarregar, avisar } = usePainel();
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fechou = useRef(false);
  const impedimento = motivoParaNaoFechar(conta);

  async function confirmar(evento: MouseEvent) {
    evento.preventDefault();
    if (salvando || impedimento) return;
    setSalvando(true);
    const resultado = await fecharConta(cliente, conta.id);
    setSalvando(false);
    if (resultado.ok) {
      fechou.current = true;
      setAberto(false);
      avisar(`Conta da ${mesa} fechada. Total: ${formatarPreco(resultado.total_centavos)}.`);
    } else {
      setErro(mensagemDoFechamento(resultado));
    }
    void recarregar();
  }

  return (
    <AlertDialog.Root
      open={aberto}
      onOpenChange={(abrir) => {
        if (salvando) return;
        setAberto(abrir);
        if (abrir) {
          setErro(null);
          fechou.current = false;
        }
      }}
    >
      <AlertDialog.Trigger asChild>
        <Button className="mt-4 w-full" variant={pedidoDeConta ? "default" : "outline"}>
          Fechar conta<span className="sr-only"> da {mesa}</span>
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/70 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content
          className="fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[90dvh] max-w-md -translate-y-1/2 overflow-y-auto overscroll-contain rounded-3xl border border-border bg-carvao-2 p-6 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          onCloseAutoFocus={(evento) => {
            if (fechou.current) {
              evento.preventDefault();
              onFechada();
            }
          }}
        >
          <AlertDialog.Title className="titulo-letreiro text-4xl text-creme">Fechar a conta da {mesa}?</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-fumaca">
            Total de <strong className="text-creme">{formatarPreco(conta.total_centavos)}</strong>
            {pedidoDeConta?.forma_pagamento ? (
              <> · {textoDoPagamento(pedidoDeConta.forma_pagamento, pedidoDeConta.troco_para_centavos)}</>
            ) : null}
            . O
            pagamento é feito com a equipe; depois de fechada, a mesa fica livre para os próximos clientes.
          </AlertDialog.Description>

          <ul className="mt-4 divide-y divide-border rounded-2xl border border-border">
            {conta.pedidos.map((pedido) => (
              <li key={pedido.numero} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="font-semibold text-creme tabular-nums">{numeroDoPedido(pedido.numero)}</span>
                <SeloStatus status={pedido.status} fundo="carvao" />
                <span
                  className={cn(
                    "ml-auto text-creme tabular-nums",
                    pedido.status === "cancelado" && "text-fumaca line-through",
                  )}
                >
                  {formatarPreco(pedido.total_centavos)}
                </span>
              </li>
            ))}
          </ul>

          {impedimento ? (
            <p className="mt-4 rounded-xl border border-ambar/40 bg-[#241b10] px-4 py-3 text-sm text-creme">{impedimento}</p>
          ) : null}
          <p role="alert" className="mt-3 text-sm font-medium text-destructive empty:hidden">
            {erro}
          </p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="outline" aria-disabled={salvando}>
                Voltar
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button onClick={confirmar} aria-disabled={salvando || impedimento !== null}>
                {salvando ? "Fechando…" : "Fechar conta"}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
