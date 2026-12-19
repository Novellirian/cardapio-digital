"use client";

import { useId, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { AlertDialog } from "radix-ui";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const estiloDoCampo =
  "h-11 w-full rounded-xl border border-border bg-carvao px-3 text-base text-creme placeholder:text-fumaca/70 aria-invalid:border-destructive";

/** Campo de texto com rótulo, dica e erro ligados ao campo. */
export function Campo({
  rotulo,
  dica,
  erro,
  className,
  ...props
}: ComponentProps<"input"> & { rotulo: string; dica?: ReactNode; erro?: string | null }) {
  const gerado = useId();
  const id = props.id ?? gerado;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-creme">
        {rotulo}
      </label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={[dica ? `${id}-dica` : "", erro ? `${id}-erro` : ""].join(" ").trim() || undefined}
        className={cn(estiloDoCampo, "mt-1.5")}
        {...props}
      />
      {dica ? (
        <p id={`${id}-dica`} className="mt-1 text-xs text-fumaca">
          {dica}
        </p>
      ) : null}
      {erro ? (
        <p id={`${id}-erro`} className="mt-1 text-sm font-medium text-destructive">
          {erro}
        </p>
      ) : null}
    </div>
  );
}

/** Liga e desliga na hora (esgotado, oculto, ativa), com o estado anunciado pelo leitor de tela. */
export function Chave({
  ligada,
  onMudar,
  rotulo,
  textoLigada,
  textoDesligada,
  tom = "brasa",
  desabilitada,
}: {
  ligada: boolean;
  onMudar: (ligada: boolean) => void;
  /** Nome completo para o leitor de tela, ex.: "Esgotado: Fumaça Bacon". */
  rotulo: string;
  textoLigada: string;
  textoDesligada: string;
  tom?: "brasa" | "aberto";
  desabilitada?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligada}
      aria-label={rotulo}
      aria-disabled={desabilitada}
      onClick={() => !desabilitada && onMudar(!ligada)}
      className={cn(
        "inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm font-semibold whitespace-nowrap transition-colors aria-disabled:opacity-60",
        ligada
          ? tom === "brasa"
            ? "border-brasa/60 bg-brasa/15 text-creme"
            : "border-aberto/50 bg-aberto/12 text-creme"
          : "border-border text-fumaca hover:text-creme",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "relative h-4 w-7 rounded-full transition-colors",
          ligada ? (tom === "brasa" ? "bg-brasa" : "bg-aberto") : "bg-carvao-3",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-3 rounded-full bg-creme transition-transform",
            ligada && "translate-x-3",
          )}
        />
      </span>
      {ligada ? textoLigada : textoDesligada}
    </button>
  );
}

/** Botões "Subir" e "Descer" (PAIN-09): ordenar sem arrastar, também pelo teclado. */
export function BotoesDeOrdem({
  nome,
  primeiro,
  ultimo,
  chave,
  onMover,
}: {
  nome: string;
  primeiro: boolean;
  ultimo: boolean;
  /** Identifica os botões para devolver o foco depois que a lista muda: data-mover="{chave}-subir". */
  chave: string;
  onMover: (direcao: "subir" | "descer") => void;
}) {
  return (
    <span className="inline-flex gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-9"
        data-mover={`${chave}-subir`}
        aria-disabled={primeiro}
        onClick={() => !primeiro && onMover("subir")}
      >
        <ChevronUp aria-hidden />
        <span className="sr-only">Subir {nome}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-9"
        data-mover={`${chave}-descer`}
        aria-disabled={ultimo}
        onClick={() => !ultimo && onMover("descer")}
      >
        <ChevronDown aria-hidden />
        <span className="sr-only">Descer {nome}</span>
      </Button>
    </span>
  );
}

/**
 * Confirmação antes de excluir (PAIN-10) ou de outra ação sem volta (novo QR da mesa).
 * `onConfirmar` devolve a mensagem de erro, ou null.
 */
export function ConfirmarExclusao({
  titulo,
  descricao,
  rotuloDoBotao,
  textoDoGatilho = "Excluir",
  rotuloDoGatilho,
  onConfirmar,
  classeDoGatilho,
  textoEnquanto = "Excluindo…",
  itemSome = true,
}: {
  titulo: string;
  descricao: ReactNode;
  rotuloDoBotao: string;
  textoDoGatilho?: string;
  /** Texto completo do gatilho para o leitor de tela, ex.: "Excluir a categoria Bebidas". */
  rotuloDoGatilho: string;
  onConfirmar: () => Promise<string | null>;
  classeDoGatilho?: string;
  textoEnquanto?: string;
  /** O item sai da lista depois de confirmar: o foco vai para o conteúdo, e não para o gatilho que sumiu. */
  itemSome?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const excluiu = useRef(false);

  async function confirmar(evento: MouseEvent) {
    evento.preventDefault();
    if (salvando) return;
    setSalvando(true);
    const problema = await onConfirmar();
    setSalvando(false);
    if (problema) setErro(problema);
    else {
      excluiu.current = true;
      setAberto(false);
    }
  }

  return (
    <AlertDialog.Root
      open={aberto}
      onOpenChange={(abrir) => {
        if (salvando) return;
        setAberto(abrir);
        if (abrir) {
          setErro(null);
          excluiu.current = false;
        }
      }}
    >
      <AlertDialog.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn("text-destructive hover:bg-destructive/10", classeDoGatilho)}
          aria-label={rotuloDoGatilho}
        >
          {textoDoGatilho}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/70 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content
          className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-3xl border border-border bg-carvao-2 p-6 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          onCloseAutoFocus={(evento) => {
            // O item excluído some com o botão que abriu a confirmação: o foco vai para o conteúdo.
            if (excluiu.current && itemSome) {
              evento.preventDefault();
              document.getElementById("conteudo")?.focus();
            }
          }}
        >
          <AlertDialog.Title className="titulo-letreiro text-4xl text-creme">{titulo}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-3 text-pretty text-fumaca">{descricao}</div>
          </AlertDialog.Description>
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
              <Button onClick={confirmar} aria-disabled={salvando} className="bg-[#b91c1c] text-creme shadow-none hover:bg-[#c92a2a]">
                {salvando ? textoEnquanto : rotuloDoBotao}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** Cabeçalho das telas de cadastro. */
export function TituloDaTela({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <h1 className="titulo-letreiro text-5xl text-creme">{titulo}</h1>
      {children}
    </div>
  );
}

/** Falha ao carregar uma tela de cadastro. */
export function FalhaNoCadastro({ onTentarDeNovo }: { onTentarDeNovo: () => void }) {
  return (
    <div className="rounded-2xl border border-border bg-carvao-2 px-6 py-12 text-center">
      <p className="text-lg font-semibold text-creme">Não foi possível carregar.</p>
      <p className="mt-1 text-fumaca">Confira a internet e tente de novo.</p>
      <Button className="mt-5" onClick={onTentarDeNovo}>
        Tentar de novo
      </Button>
    </div>
  );
}

/** Esqueleto de lista. */
export function ListaCarregando({ linhas = 5 }: { linhas?: number }) {
  return (
    <div aria-hidden className="space-y-3">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-carvao-2" />
      ))}
    </div>
  );
}
