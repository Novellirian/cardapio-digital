"use client";

import { useId, useRef, useState, type RefObject } from "react";
import { Dialog } from "radix-ui";
import { Minus, Plus, QrCode, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  alternarOpcao,
  ehEscolhaUnica,
  ehObrigatorio,
  opcoesEscolhidas,
  precoUnitario,
  primeiroGrupoPendente,
  situacaoDosGrupos,
  textoDaRegra,
  textoDoQueFalta,
  type Escolhas,
} from "@/lib/cardapio/adicionais";
import type { Grupo, Produto } from "@/lib/cardapio/tipos";
import { OBSERVACAO_MAXIMA, QUANTIDADE_MAXIMA, type NovaLinha, type ResultadoAdicao } from "@/lib/carrinho";
import { formatarPreco } from "@/lib/dinheiro";
import { cn } from "@/lib/utils";
import { SeloEsgotado } from "./cartao-produto";
import { FotoProduto } from "./foto-produto";

export type ModoCardapio =
  | { tipo: "pedido"; aceitaPedidos: boolean; motivoBloqueio: string | null }
  | { tipo: "consulta" };

type Props = {
  produto: Produto | null;
  aberto: boolean;
  modo: ModoCardapio;
  onFechar: () => void;
  /** Elemento que abriu a janela, para devolver o foco a ele ao fechar. */
  gatilho?: RefObject<HTMLElement | null>;
  onAdicionar: (linha: NovaLinha) => ResultadoAdicao["tipo"];
};

/** Janela do produto: adicionais, observação, quantidade e o botão com o valor (CARD-06 a CARD-09, CARR-06, CARR-07). */
export function DialogoProduto({ produto, aberto, modo, onFechar, gatilho, onAdicionar }: Props) {
  return (
    <Dialog.Root open={aberto} onOpenChange={(abrir) => (abrir ? null : onFechar())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col overflow-hidden rounded-t-[1.75rem] border border-b-0 border-border bg-carvao-2 shadow-2xl outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-10 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-10 data-[state=open]:duration-300",
            "md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:max-h-[88dvh] md:w-full md:max-w-xl md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[1.75rem] md:border-b",
          )}
          onCloseAutoFocus={(evento) => {
            if (gatilho?.current?.isConnected) {
              evento.preventDefault();
              gatilho.current.focus();
            }
          }}
        >
          {produto ? (
            <ConteudoProduto key={produto.id} produto={produto} modo={modo} onAdicionar={onAdicionar} />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ConteudoProduto({
  produto,
  modo,
  onAdicionar,
}: {
  produto: Produto;
  modo: ModoCardapio;
  onAdicionar: Props["onAdicionar"];
}) {
  const [escolhas, setEscolhas] = useState<Escolhas>({});
  const [quantidade, setQuantidade] = useState(1);
  const [observacao, setObservacao] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [grupoComErro, setGrupoComErro] = useState<string | null>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const idObservacao = useId();

  const podePedir = modo.tipo === "pedido" && modo.aceitaPedidos;
  const situacoes = situacaoDosGrupos(produto.grupos, escolhas);
  const pendente = primeiroGrupoPendente(produto.grupos, escolhas);
  const total = precoUnitario(produto, escolhas) * quantidade;

  function escolher(grupo: Grupo, opcaoId: string) {
    const opcao = grupo.opcoes.find((o) => o.id === opcaoId);
    if (!opcao) return;
    setEscolhas((atuais) => alternarOpcao(atuais, grupo, opcao));
    setAviso(null);
    if (grupoComErro === grupo.id) setGrupoComErro(null);
  }

  function adicionar() {
    if (!podePedir) return;
    if (pendente) {
      // CARR-06: explica o que falta e leva o foco até o grupo.
      const escolhidas = escolhas[pendente.id]?.length ?? 0;
      setAviso(textoDoQueFalta(pendente, escolhidas));
      setGrupoComErro(pendente.id);
      const campo = corpo.current?.querySelector<HTMLInputElement>(
        `[data-grupo="${pendente.id}"] input:not(:disabled)`,
      );
      campo?.focus();
      campo?.closest("fieldset")?.scrollIntoView({ block: "center" });
      return;
    }
    const resultado = onAdicionar({
      produtoId: produto.id,
      nome: produto.nome,
      fotoPath: produto.foto_path,
      precoProdutoCentavos: produto.preco_centavos,
      opcoes: opcoesEscolhidas(produto, escolhas),
      observacao,
      quantidade,
    });
    if (resultado === "limite_quantidade") {
      setAviso(`Este item já está no carrinho. O máximo é ${QUANTIDADE_MAXIMA} unidades por item.`);
    } else if (resultado === "limite_linhas") {
      setAviso("O carrinho chegou ao limite de 30 itens diferentes. Envie o pedido ou remova algum item.");
    }
  }

  return (
    <>
      <div ref={corpo} className="flex-1 overflow-y-auto overscroll-contain">
        {produto.foto_path ? (
          <div className="relative aspect-[16/10] w-full bg-carvao-3">
            <FotoProduto caminho={produto.foto_path} sizes="(min-width: 768px) 576px, 100vw" />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-carvao-2 via-carvao-2/10 to-transparent"
            />
          </div>
        ) : (
          <div aria-hidden className="h-14" />
        )}

        <Dialog.Close
          className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-carvao/80 text-creme backdrop-blur-sm transition-colors hover:bg-carvao"
          aria-label="Fechar"
        >
          <X className="size-5" />
        </Dialog.Close>

        <div className={cn("px-5 pb-6 sm:px-7", produto.foto_path ? "-mt-10 relative" : "")}>
          <Dialog.Title className="titulo-letreiro text-[2.6rem] text-creme sm:text-5xl">
            {produto.nome}
          </Dialog.Title>
          {produto.descricao ? (
            <Dialog.Description className="mt-2 text-pretty text-fumaca">{produto.descricao}</Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">Detalhes do produto</Dialog.Description>
          )}
          <p className="mt-3 font-display text-3xl font-bold text-ambar">
            {formatarPreco(produto.preco_centavos)}
          </p>

          {modo.tipo === "consulta" ? (
            <ListaDeOpcoes grupos={produto.grupos} />
          ) : (
            <div className="mt-6 space-y-5">
              {situacoes.map(({ grupo, noMaximo }) => (
                <GrupoAdicionais
                  key={grupo.id}
                  grupo={grupo}
                  escolhidas={escolhas[grupo.id] ?? []}
                  noMaximo={noMaximo}
                  comErro={grupoComErro === grupo.id}
                  desabilitado={!podePedir}
                  onEscolher={escolher}
                />
              ))}

              <div>
                <label htmlFor={idObservacao} className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-semibold text-creme">Alguma observação?</span>
                  <span className="text-xs text-fumaca" aria-hidden>
                    {observacao.length}/{OBSERVACAO_MAXIMA}
                  </span>
                </label>
                <textarea
                  id={idObservacao}
                  name="observacao"
                  autoComplete="off"
                  value={observacao}
                  maxLength={OBSERVACAO_MAXIMA}
                  disabled={!podePedir}
                  onChange={(e) => setObservacao(e.target.value)}
                  rows={2}
                  placeholder="Ex.: sem cebola, molho à parte…"
                  className="mt-2 w-full resize-none rounded-xl border border-border bg-carvao px-4 py-3 text-base text-creme placeholder:text-fumaca/70 focus-visible:border-ambar disabled:opacity-50"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border bg-carvao-2/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-7">
        {modo.tipo === "consulta" ? (
          <p className="flex items-center gap-3 py-2 text-sm text-creme">
            <QrCode className="size-6 shrink-0 text-ambar" aria-hidden />
            Para pedir, leia o QR code da sua mesa.
          </p>
        ) : (
          <>
            <p role="alert" className="min-h-0 text-sm font-medium text-ambar empty:hidden">
              {podePedir ? aviso : modo.motivoBloqueio}
            </p>
            <div className={cn("flex items-center gap-3", (aviso && podePedir) || !podePedir ? "mt-2" : "")}>
              <Quantidade valor={quantidade} onMudar={setQuantidade} desabilitado={!podePedir} />
              <Button
                size="lg"
                className={cn("min-w-0 flex-1 px-6", podePedir ? "justify-between" : "justify-center")}
                onClick={adicionar}
                disabled={!podePedir}
                aria-disabled={pendente ? true : undefined}
              >
                <span>{podePedir ? "Adicionar" : "Indisponível"}</span>
                {podePedir ? (
                  <span className="font-display text-xl font-bold tabular-nums">{formatarPreco(total)}</span>
                ) : null}
              </Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function GrupoAdicionais({
  grupo,
  escolhidas,
  noMaximo,
  comErro,
  desabilitado,
  onEscolher,
}: {
  grupo: Grupo;
  escolhidas: string[];
  noMaximo: boolean;
  comErro: boolean;
  desabilitado: boolean;
  onEscolher: (grupo: Grupo, opcaoId: string) => void;
}) {
  const unica = ehEscolhaUnica(grupo);
  const obrigatorio = ehObrigatorio(grupo);
  const idRegra = useId();

  return (
    <fieldset
      data-grupo={grupo.id}
      aria-describedby={idRegra}
      aria-invalid={comErro || undefined}
      className={cn(
        "rounded-2xl border p-4 transition-colors duration-300",
        comErro ? "border-ambar bg-ambar/5" : "border-border",
      )}
    >
      <legend className="sr-only">{grupo.nome}</legend>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1" aria-hidden>
        <span className="text-lg font-semibold text-creme">{grupo.nome}</span>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            obrigatorio ? "bg-brasa/15 text-[#ff8a57]" : "bg-carvao-3 text-fumaca",
          )}
        >
          {obrigatorio ? "Obrigatório" : "Opcional"}
        </span>
      </div>
      <p id={idRegra} className="mt-0.5 text-sm text-fumaca">
        {obrigatorio ? <span className="sr-only">Obrigatório. </span> : null}
        {textoDaRegra(grupo)}
        {!unica && noMaximo ? <span className="text-ambar"> · Máximo de {grupo.maximo} escolhas</span> : null}
      </p>

      <div className="mt-3 space-y-2">
        {grupo.opcoes.map((opcao) => {
          const marcada = escolhidas.includes(opcao.id);
          const bloqueada = desabilitado || opcao.esgotado || (!unica && noMaximo && !marcada);
          return (
            <label
              key={opcao.id}
              className={cn(
                "flex min-h-13 items-center gap-3 rounded-xl border px-3.5 py-2 transition-colors duration-200",
                marcada ? "border-brasa/70 bg-brasa/10" : "border-border/70 bg-carvao/40",
                bloqueada ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-creme/30",
              )}
            >
              <input
                type={unica ? "radio" : "checkbox"}
                name={`grupo-${grupo.id}`}
                value={opcao.id}
                checked={marcada}
                disabled={bloqueada}
                onChange={() => onEscolher(grupo, opcao.id)}
                onClick={() => {
                  // Escolha única opcional: tocar de novo desmarca.
                  if (unica && marcada && !obrigatorio) onEscolher(grupo, opcao.id);
                }}
                className={cn(
                  "grid size-5 shrink-0 appearance-none place-content-center border-2 border-fumaca/70 transition-colors",
                  unica ? "rounded-full" : "rounded-md",
                  "checked:border-brasa checked:bg-brasa",
                  unica
                    ? "before:size-2 before:rounded-full before:bg-primary-foreground before:opacity-0 before:content-[''] checked:before:opacity-100"
                    : "before:h-2.5 before:w-1.5 before:translate-y-[-1px] before:rotate-45 before:border-r-2 before:border-b-2 before:border-primary-foreground before:opacity-0 before:content-[''] checked:before:opacity-100",
                )}
              />
              <span className="flex-1 text-creme">{opcao.nome}</span>
              {opcao.esgotado ? (
                <span className="text-xs font-semibold tracking-wide text-brasa uppercase">Esgotado</span>
              ) : opcao.preco_centavos > 0 ? (
                <span className="text-sm text-fumaca tabular-nums">+ {formatarPreco(opcao.preco_centavos)}</span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** No cardápio de consulta, as opções aparecem só como informação (CARD-10). */
function ListaDeOpcoes({ grupos }: { grupos: Grupo[] }) {
  if (grupos.length === 0) return null;
  return (
    <div className="mt-6 space-y-4">
      {grupos.map((grupo) => (
        <section key={grupo.id} className="rounded-2xl border border-border p-4">
          <h3 className="font-semibold text-creme">{grupo.nome}</h3>
          <p className="text-sm text-fumaca">{textoDaRegra(grupo)}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {grupo.opcoes.map((opcao) => (
              <li key={opcao.id} className="flex justify-between gap-3 text-creme">
                <span className={opcao.esgotado ? "text-fumaca line-through" : undefined}>{opcao.nome}</span>
                {opcao.esgotado ? (
                  <SeloEsgotado className="rotate-0 border px-1.5 text-xs" />
                ) : opcao.preco_centavos > 0 ? (
                  <span className="text-fumaca tabular-nums">+ {formatarPreco(opcao.preco_centavos)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Quantidade({
  valor,
  onMudar,
  desabilitado,
}: {
  valor: number;
  onMudar: (valor: number) => void;
  desabilitado: boolean;
}) {
  return (
    <div className="flex items-center rounded-full border border-border bg-carvao" role="group" aria-label="Quantidade">
      <button
        type="button"
        className="grid size-12 place-items-center rounded-full text-creme transition-colors hover:bg-creme/8 disabled:opacity-35"
        onClick={() => onMudar(valor - 1)}
        disabled={desabilitado || valor <= 1}
        aria-label="Diminuir quantidade"
      >
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <output className="w-6 text-center font-display text-xl font-bold tabular-nums" aria-live="polite">
        {valor}
      </output>
      <button
        type="button"
        className="grid size-12 place-items-center rounded-full text-creme transition-colors hover:bg-creme/8 disabled:opacity-35"
        onClick={() => onMudar(valor + 1)}
        disabled={desabilitado || valor >= QUANTIDADE_MAXIMA}
        aria-label="Aumentar quantidade"
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
