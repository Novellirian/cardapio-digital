"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { ArrowRight, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { modoDemo } from "@/lib/ambiente";
import { formatarPreco } from "@/lib/dinheiro";
import { carregarEventos } from "@/lib/painel/consultas";
import { htmlDaImpressao, imprimir, type FormatoDeImpressao } from "@/lib/painel/impressao";
import {
  dataEHoraNoFuso,
  estaAtivo,
  horaNoFuso,
  MOTIVO_MAXIMO,
  MOTIVOS_DE_CANCELAMENTO,
  PROXIMO_PASSO,
  STATUS_NO_PAINEL,
} from "@/lib/painel/mensagens";
import type { EventoDoPedido, PedidoDoPainel } from "@/lib/painel/tipos";
import { numeroDoPedido } from "@/lib/pedidos/mensagens";
import { cn } from "@/lib/utils";
import { usePainel } from "./provedor-painel";
import { SeloStatus } from "./selo-status";
import { useMudarStatus } from "./use-mudar-status";

type Props = {
  pedido: PedidoDoPainel | null;
  onFechar: () => void;
  /** Para onde vai o foco quando o botão que abriu o detalhe sumiu (o pedido mudou de coluna). */
  focarAoFechar?: () => void;
};

/**
 * Detalhe do pedido em painel lateral: itens com valores, linha do tempo (STAT-06),
 * avançar, cancelar com motivo (STAT-04) e imprimir (PAIN-06).
 */
export function DetalhePedido({ pedido, onFechar, focarAoFechar }: Props) {
  const origem = useRef<Element | null>(null);
  return (
    <Dialog.Root open={pedido !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/65 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-carvao-2 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right-8 data-[state=open]:fade-in-0"
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            origem.current = document.activeElement;
          }}
          onCloseAutoFocus={(evento) => {
            // O detalhe abre sem Dialog.Trigger: o foco volta para quem abriu, se ainda existir.
            evento.preventDefault();
            if (origem.current instanceof HTMLElement && origem.current.isConnected) origem.current.focus();
            else focarAoFechar?.();
          }}
        >
          {pedido ? <Conteudo key={pedido.id} pedido={pedido} onFechar={onFechar} /> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Conteudo({ pedido, onFechar }: { pedido: PedidoDoPainel; onFechar: () => void }) {
  const { cliente, loja } = usePainel();
  const { mudar, pendente } = useMudarStatus();
  const [cancelando, setCancelando] = useState(false);
  const [eventos, setEventos] = useState<{ status: string; lista: EventoDoPedido[] } | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const numero = numeroDoPedido(pedido.numero);
  const passo = estaAtivo(pedido.status) ? PROXIMO_PASSO[pedido.status] : null;
  const ativo = passo !== null;

  // Recarrega a linha do tempo quando o status muda.
  useEffect(() => {
    let atual = true;
    carregarEventos(cliente, pedido.id)
      .then((lista) => atual && setEventos({ status: pedido.status, lista }))
      .catch(() => atual && setEventos({ status: pedido.status, lista: [] }));
    return () => {
      atual = false;
    };
  }, [cliente, pedido.id, pedido.status]);

  function imprimirComo(formato: FormatoDeImpressao) {
    imprimir(htmlDaImpressao(pedido, loja, formato, modoDemo));
  }

  return (
    <>
      <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <Dialog.Title ref={titulo} tabIndex={-1} className="titulo-letreiro text-4xl text-creme outline-none">
            {pedido.mesa} <span className="text-fumaca">· {numero}</span>
          </Dialog.Title>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fumaca">
            <SeloStatus status={pedido.status} fundo="carvao" />
            <span>{dataEHoraNoFuso(pedido.criado_em, loja.fuso_horario)}</span>
            {pedido.cliente_nome ? (
              <span>
                · para <strong className="font-semibold text-creme">{pedido.cliente_nome}</strong>
              </span>
            ) : null}
          </p>
        </div>
        <Dialog.Close asChild>
          <Button variant="ghost" size="icon" className="-mr-2 shrink-0">
            <X aria-hidden />
            <span className="sr-only">Fechar</span>
          </Button>
        </Dialog.Close>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
        {pedido.status === "cancelado" ? (
          <p className="mb-4 rounded-xl border border-destructive/40 bg-[#2a1512] px-4 py-3 text-sm text-creme">
            {pedido.cancelado_por === "cliente"
              ? "Cancelado por quem fez o pedido."
              : `Cancelado pela equipe${pedido.motivo_cancelamento ? `: ${pedido.motivo_cancelamento}` : "."}`}
          </p>
        ) : null}

        <h3 className="text-sm font-bold tracking-wider text-fumaca uppercase">Itens</h3>
        <ul className="mt-2 divide-y divide-border">
          {pedido.itens.map((item, i) => (
            <li key={i} className="flex justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="font-semibold text-creme">
                  {item.quantidade}× {item.nome}
                </span>
                {item.opcoes.length > 0 ? <span className="block text-sm text-fumaca">{item.opcoes.join(" · ")}</span> : null}
                {item.observacao ? <span className="block text-sm text-ambar">“{item.observacao}”</span> : null}
              </span>
              <span className="shrink-0 text-creme tabular-nums">{formatarPreco(item.total_centavos)}</span>
            </li>
          ))}
        </ul>
        {pedido.observacao ? (
          <p className="mt-2 rounded-xl bg-carvao-3 px-4 py-3 text-sm text-creme">
            <span className="font-semibold">Observação:</span> {pedido.observacao}
          </p>
        ) : null}
        <p className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
          <span className="font-semibold text-fumaca">Total</span>
          <span
            className={cn(
              "font-display text-3xl font-bold text-creme tabular-nums",
              pedido.status === "cancelado" && "text-fumaca line-through",
            )}
          >
            {formatarPreco(pedido.total_centavos)}
          </span>
        </p>

        <h3 className="mt-7 text-sm font-bold tracking-wider text-fumaca uppercase">Linha do tempo</h3>
        {eventos ? (
          <ol className="mt-3 space-y-0">
            {eventos.lista.map((evento, i) => (
              <li key={i} className="relative flex gap-3 pb-4 pl-5 last:pb-0">
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-1.5 left-0 size-2.5 rounded-full",
                    evento.status === "cancelado" ? "bg-destructive" : "bg-brasa",
                  )}
                />
                {i < eventos.lista.length - 1 ? (
                  <span aria-hidden className="absolute top-4 bottom-0 left-[4.5px] w-px bg-border" />
                ) : null}
                <span className="w-12 shrink-0 text-sm text-fumaca tabular-nums">
                  {horaNoFuso(evento.criado_em, loja.fuso_horario)}
                </span>
                <span className="text-sm text-creme">
                  {STATUS_NO_PAINEL[evento.status]}
                  <span className="text-fumaca"> · {evento.autor === "cliente" ? "pelo cliente" : "pela equipe"}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-fumaca">Carregando…</p>
        )}

        {cancelando && ativo ? (
          <FormCancelar
            numero={numero}
            pendente={pendente === pedido.id}
            onVoltar={() => {
              setCancelando(false);
              window.setTimeout(() => titulo.current?.focus(), 0);
            }}
            onConfirmar={async (motivo) => {
              const ok = await mudar(pedido, "cancelado", motivo);
              if (ok) onFechar();
            }}
          />
        ) : null}
      </div>

      <footer className="space-y-3 border-t border-border px-5 py-4">
        {passo && !cancelando ? (
          <Button
            className="w-full"
            aria-disabled={pendente === pedido.id}
            onClick={async () => {
              if (pendente) return;
              const ok = await mudar(pedido, passo.status);
              if (ok && passo.status === "entregue") onFechar();
            }}
          >
            {pendente === pedido.id ? "Salvando…" : passo.acao}
            {pendente === pedido.id ? null : <ArrowRight aria-hidden />}
          </Button>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-sm text-fumaca">
            <Printer aria-hidden className="size-4" />
            Imprimir:
          </span>
          <Button variant="outline" size="sm" onClick={() => imprimirComo("cupom")}>
            Cupom 80 mm
          </Button>
          <Button variant="outline" size="sm" onClick={() => imprimirComo("folha")}>
            Folha
          </Button>
          {ativo && !cancelando ? (
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto text-destructive underline decoration-destructive/40 underline-offset-4"
              onClick={() => setCancelando(true)}
            >
              Cancelar pedido
            </Button>
          ) : null}
        </div>
      </footer>
    </>
  );
}

function FormCancelar({
  numero,
  pendente,
  onVoltar,
  onConfirmar,
}: {
  numero: string;
  pendente: boolean;
  onVoltar: () => void;
  onConfirmar: (motivo: string) => void;
}) {
  const [escolha, setEscolha] = useState<string>("");
  const [outro, setOutro] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const idErro = useId();
  const legenda = useRef<HTMLLegendElement>(null);

  useEffect(() => {
    legenda.current?.scrollIntoView({ block: "nearest" });
  }, []);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (pendente) return;
    const motivo = escolha === "outro" ? outro.trim() : escolha;
    if (!motivo) {
      setErro(escolha === "outro" ? "Escreva o motivo." : "Escolha um motivo.");
      return;
    }
    setErro(null);
    onConfirmar(motivo);
  }

  return (
    <form onSubmit={enviar} className="mt-7 rounded-2xl border border-destructive/40 bg-[#1f1411] p-4" noValidate>
      <fieldset aria-describedby={erro ? idErro : undefined}>
        <legend ref={legenda} className="font-semibold text-creme">
          Por que cancelar o pedido {numero}?
        </legend>
        <p className="mt-1 text-sm text-fumaca">O cliente vê este motivo no celular.</p>
        <div className="mt-3 space-y-1">
          {[...MOTIVOS_DE_CANCELAMENTO, "outro"].map((motivo, i) => (
            <label
              key={motivo}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 hover:bg-creme/5 has-checked:bg-creme/8"
            >
              <input
                type="radio"
                name="motivo"
                value={motivo}
                checked={escolha === motivo}
                onChange={() => setEscolha(motivo)}
                autoFocus={i === 0}
                className="size-4 accent-brasa"
              />
              <span className="text-creme">{motivo === "outro" ? "Outro motivo" : motivo}</span>
            </label>
          ))}
        </div>
        {escolha === "outro" ? (
          <div className="mt-2">
            <label htmlFor="motivo-outro" className="text-sm font-semibold text-creme">
              Motivo
            </label>
            <input
              id="motivo-outro"
              value={outro}
              onChange={(e) => setOutro(e.target.value)}
              maxLength={MOTIVO_MAXIMO}
              autoComplete="off"
              className="mt-1 h-11 w-full rounded-xl border border-border bg-carvao px-3 text-creme placeholder:text-fumaca/70"
            />
            <p className="mt-1 text-right text-xs text-fumaca tabular-nums">
              {outro.length}/{MOTIVO_MAXIMO}
            </p>
          </div>
        ) : null}
      </fieldset>
      <p id={idErro} role="alert" className="mt-2 text-sm font-medium text-destructive empty:hidden">
        {erro}
      </p>
      <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onVoltar}>
          Voltar
        </Button>
        <Button type="submit" aria-disabled={pendente} className="bg-[#b91c1c] text-creme shadow-none hover:bg-[#c92a2a]">
          {pendente ? "Cancelando…" : "Confirmar cancelamento"}
        </Button>
      </div>
    </form>
  );
}
