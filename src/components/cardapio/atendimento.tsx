"use client";

import { useId, useRef, useState, useTransition, type FormEvent, type ReactNode, type Ref, type RefObject } from "react";
import { Dialog } from "radix-ui";
import { Banknote, BellRing, Check, CreditCard, LoaderCircle, QrCode, ReceiptText, X } from "lucide-react";
import { chamarEquipe } from "@/app/mesa/[codigo]/acoes";
import { Button } from "@/components/ui/button";
import type { FormaPagamento } from "@/lib/cardapio/tipos";
import { formatarPreco } from "@/lib/dinheiro";
import {
  NOME_DA_FORMA,
  centavosDoTexto,
  mensagemDoChamado,
  textoDoPagamento,
  textoHaQuanto,
} from "@/lib/pedidos/mensagens";
import type { PedidoDeChamado } from "@/lib/pedidos/esquemas";
import type { ChamadosAbertos, ResultadoChamado } from "@/lib/pedidos/tipos";
import { cn } from "@/lib/utils";

type Props = {
  codigo: string;
  chamados: ChamadosAbertos;
  /** Total da conta aberta; nulo quando a mesa ainda não pediu nada. */
  totalDaConta: number | null;
  formas: FormaPagamento[];
  /** Hora do servidor, em milissegundos. */
  agora: number;
  onAnunciar: (texto: string) => void;
};

async function chamar(codigo: string, pedido: PedidoDeChamado): Promise<ResultadoChamado> {
  try {
    return await chamarEquipe(codigo, pedido);
  } catch {
    return { ok: false, erro: "falha" };
  }
}

/**
 * "Chamar garçom" e "Pedir a conta" (CHAM-01 a CHAM-04).
 * Com o chamado aberto, o botão mostra há quanto tempo a mesa chamou, em vez de chamar de novo.
 */
export function Atendimento({ codigo, chamados, totalDaConta, formas, agora, onAnunciar }: Props) {
  const [chamandoGarcom, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [contaAberta, setContaAberta] = useState(false);
  const botaoConta = useRef<HTMLButtonElement>(null);

  function chamarGarcom() {
    if (chamados.garcom || chamandoGarcom) return;
    setErro(null);
    iniciar(async () => {
      const resultado = await chamar(codigo, { tipo: "garcom", forma: null, trocoPara: null });
      if (resultado.ok) onAnunciar("Garçom chamado. Ele já vem até a mesa.");
      else setErro(mensagemDoChamado(resultado));
    });
  }

  const garcom = chamados.garcom;
  const conta = chamados.conta;

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <BotaoChamado
          icone={garcom ? <Check aria-hidden /> : chamandoGarcom ? <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden /> : <BellRing aria-hidden />}
          titulo={garcom ? "Garçom chamado" : chamandoGarcom ? "Chamando…" : "Chamar garçom"}
          detalhe={garcom ? `${textoHaQuanto(agora - Date.parse(garcom.criado_em))}. Já vem.` : "Para pedir ajuda na mesa"}
          ativo={Boolean(garcom)}
          indisponivel={Boolean(garcom) || chamandoGarcom}
          onClick={chamarGarcom}
        />
        <BotaoChamado
          ref={botaoConta}
          icone={conta ? <Check aria-hidden /> : <ReceiptText aria-hidden />}
          titulo={conta ? "Conta pedida" : "Pedir a conta"}
          detalhe={
            conta
              ? `${textoHaQuanto(agora - Date.parse(conta.criado_em))}. ${textoDoPagamento(conta.forma_pagamento, conta.troco_para_centavos)}.`
              : totalDaConta === null
                ? "Depois do primeiro pedido"
                : `Total ${formatarPreco(totalDaConta)}`
          }
          ativo={Boolean(conta)}
          indisponivel={Boolean(conta) || totalDaConta === null}
          onClick={() => {
            if (conta || totalDaConta === null) return;
            setErro(null);
            setContaAberta(true);
          }}
        />
      </div>
      <p role="alert" className="mt-3 text-sm font-medium text-destructive empty:hidden">
        {erro}
      </p>

      {totalDaConta !== null && !conta ? (
        <DialogoConta
          aberto={contaAberta}
          onFechar={() => setContaAberta(false)}
          codigo={codigo}
          total={totalDaConta}
          formas={formas}
          gatilho={botaoConta}
          onPedida={(forma) => {
            setContaAberta(false);
            onAnunciar(`Conta pedida (${NOME_DA_FORMA[forma]}). A equipe já vem até a mesa.`);
          }}
        />
      ) : null}
    </div>
  );
}

function BotaoChamado({
  ref,
  icone,
  titulo,
  detalhe,
  ativo,
  indisponivel,
  onClick,
}: {
  ref?: Ref<HTMLButtonElement>;
  icone: ReactNode;
  titulo: string;
  detalhe: string;
  ativo: boolean;
  indisponivel: boolean;
  onClick: () => void;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-disabled={indisponivel}
      className={cn(
        "group flex min-h-32 flex-col items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors duration-200 ease-brasa",
        ativo
          ? "border-aberto/50 bg-aberto/8"
          : indisponivel
            ? "cursor-not-allowed border-border bg-carvao-2 opacity-70"
            : "border-border bg-carvao-2 hover:border-brasa/60 hover:bg-carvao-3",
      )}
    >
      <span
        className={cn(
          "grid size-11 place-items-center rounded-full [&_svg]:size-5",
          ativo ? "bg-aberto text-carvao" : "bg-brasa/15 text-brasa",
        )}
      >
        {icone}
      </span>
      <span>
        <span className="block text-lg leading-tight font-semibold text-creme">{titulo}</span>
        <span className="mt-1 block text-sm text-pretty text-fumaca">{detalhe}</span>
      </span>
    </button>
  );
}

const ICONE_DA_FORMA: Record<FormaPagamento, ReactNode> = {
  cartao: <CreditCard aria-hidden />,
  pix: <QrCode aria-hidden />,
  dinheiro: <Banknote aria-hidden />,
};

const DETALHE_DA_FORMA: Record<FormaPagamento, string> = {
  cartao: "Crédito ou débito, na maquininha",
  pix: "A equipe traz o QR code",
  dinheiro: "Informe se precisa de troco",
};

/** Janela "Pedir a conta": forma de pagamento e troco (CHAM-02, PAG-02). */
function DialogoConta({
  aberto,
  onFechar,
  codigo,
  total,
  formas,
  gatilho,
  onPedida,
}: {
  aberto: boolean;
  onFechar: () => void;
  codigo: string;
  total: number;
  formas: FormaPagamento[];
  gatilho: RefObject<HTMLButtonElement | null>;
  onPedida: (forma: FormaPagamento) => void;
}) {
  const [forma, setForma] = useState<FormaPagamento | null>(null);
  const [troco, setTroco] = useState("");
  const [erro, setErro] = useState<{ campo: "forma" | "troco" | null; texto: string } | null>(null);
  const [pedindo, iniciar] = useTransition();
  const primeiraForma = useRef<HTMLInputElement>(null);
  const campoTroco = useRef<HTMLInputElement>(null);
  const id = useId();

  function pedir(evento: FormEvent) {
    evento.preventDefault();
    if (pedindo) return;
    if (!forma) {
      setErro({ campo: "forma", texto: "Escolha como você vai pagar." });
      primeiraForma.current?.focus();
      return;
    }
    let trocoPara: number | null = null;
    if (forma === "dinheiro" && troco.trim()) {
      trocoPara = centavosDoTexto(troco);
      if (trocoPara === null || trocoPara <= total) {
        setErro({
          campo: "troco",
          texto:
            trocoPara === null
              ? "Digite o valor em reais, por exemplo 100 ou 100,00."
              : `O troco precisa ser para um valor maior que o total da conta (${formatarPreco(total)}).`,
        });
        campoTroco.current?.focus();
        return;
      }
    }
    setErro(null);
    iniciar(async () => {
      const resultado = await chamar(codigo, { tipo: "conta", forma, trocoPara });
      if (resultado.ok) onPedida(forma);
      else setErro({ campo: resultado.erro === "troco_invalido" ? "troco" : null, texto: mensagemDoChamado(resultado) });
    });
  }

  return (
    <Dialog.Root open={aberto} onOpenChange={(abrir) => (abrir ? null : onFechar())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 max-h-[94dvh] overflow-y-auto rounded-t-[1.75rem] border border-b-0 border-border bg-carvao-2 px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl outline-none sm:px-7",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-10 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-10 data-[state=open]:duration-300",
            "md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-full md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[1.75rem] md:border-b md:pb-7",
          )}
          onCloseAutoFocus={(evento) => {
            if (gatilho.current?.isConnected) {
              evento.preventDefault();
              gatilho.current.focus();
            }
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="titulo-letreiro text-5xl text-creme">
              Pedir a <span className="acento-serifa text-brasa">conta</span>
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" className="-mt-1 -mr-2" aria-label="Fechar">
                <X aria-hidden />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-2 text-fumaca">
            Total da mesa: <strong className="font-semibold text-creme tabular-nums">{formatarPreco(total)}</strong>. Escolha
            como vai pagar e a equipe já vem com o que precisa.
          </Dialog.Description>

          <form onSubmit={pedir} className="mt-6" noValidate>
            <fieldset aria-describedby={erro?.campo === "forma" ? `${id}-erro` : undefined}>
              <legend className="text-lg font-semibold text-creme">Forma de pagamento</legend>
              <div className="mt-3 grid gap-2">
                {formas.map((f, i) => (
                  <label
                    key={f}
                    className={cn(
                      "flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border px-4 py-3 transition-colors duration-200",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ambar",
                      forma === f ? "border-brasa bg-brasa/10" : "border-border bg-carvao hover:border-creme/30",
                    )}
                  >
                    <input
                      ref={i === 0 ? primeiraForma : undefined}
                      type="radio"
                      name="forma"
                      value={f}
                      checked={forma === f}
                      onChange={() => {
                        setForma(f);
                        setErro(null);
                      }}
                      className="sr-only"
                    />
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-5", forma === f ? "bg-brasa text-primary-foreground" : "bg-carvao-3 text-creme")}>
                      {ICONE_DA_FORMA[f]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-creme">{NOME_DA_FORMA[f]}</span>
                      <span className="block text-sm text-fumaca">{DETALHE_DA_FORMA[f]}</span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full border-2",
                        forma === f ? "border-brasa bg-brasa" : "border-creme/30",
                      )}
                    >
                      {forma === f ? <span className="size-2 rounded-full bg-carvao" /> : null}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {forma === "dinheiro" ? (
              <div className="mt-5">
                <label htmlFor={`${id}-troco`} className="font-semibold text-creme">
                  Troco para quanto? <span className="font-normal text-fumaca">(opcional)</span>
                </label>
                <div className="relative mt-2">
                  <span aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fumaca">
                    R$
                  </span>
                  <input
                    ref={campoTroco}
                    id={`${id}-troco`}
                    name="troco"
                    inputMode="decimal"
                    autoComplete="off"
                    value={troco}
                    onChange={(e) => setTroco(e.target.value)}
                    aria-invalid={erro?.campo === "troco"}
                    aria-describedby={`${id}-troco-ajuda${erro?.campo === "troco" ? ` ${id}-erro` : ""}`}
                    placeholder="100,00"
                    className="w-full rounded-xl border border-border bg-carvao py-3 pr-4 pl-11 text-base text-creme tabular-nums placeholder:text-fumaca/60 focus-visible:border-ambar aria-invalid:border-destructive"
                  />
                </div>
                <p id={`${id}-troco-ajuda`} className="mt-1.5 text-sm text-fumaca">
                  Deixe em branco se não precisar de troco.
                </p>
              </div>
            ) : null}

            <p id={`${id}-erro`} role="alert" className="mt-4 text-sm font-medium text-destructive empty:hidden">
              {erro?.texto}
            </p>

            <Button type="submit" size="lg" className="mt-5 w-full" aria-disabled={pedindo}>
              {pedindo ? (
                <>
                  <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />
                  Pedindo…
                </>
              ) : (
                "Pedir a conta"
              )}
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
