"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { enviarPedido } from "@/app/mesa/[codigo]/acoes";
import { Button } from "@/components/ui/button";
import { modoDemo } from "@/lib/ambiente";
import { itensParaEnvio, totalDoCarrinho, type LinhaCarrinho } from "@/lib/carrinho";
import { useCarrinho } from "@/lib/carrinho-store";
import { formatarPreco } from "@/lib/dinheiro";
import { NOME_MAXIMO, OBSERVACAO_GERAL_MAXIMA } from "@/lib/pedidos/esquemas";
import { mensagemDoEnvio } from "@/lib/pedidos/mensagens";
import type { ResultadoEnvio } from "@/lib/pedidos/tipos";
import { useMeusPedidos } from "@/lib/pedidos-store";
import { cn } from "@/lib/utils";

export type ProblemaDaLinha = "indisponivel" | "refazer";

type Props = {
  codigo: string;
  linhas: LinhaCarrinho[];
  /** Linhas recusadas no envio, pela chave da linha (PED-03). */
  onProblemas: (problemas: Record<string, ProblemaDaLinha>) => void;
  onEnviado: (numero: number) => void;
};

const CAMPO =
  "mt-2 w-full rounded-xl border border-border bg-carvao px-4 py-3 text-base text-creme placeholder:text-fumaca/70 focus-visible:border-ambar disabled:opacity-60";

/**
 * Nome, observação e envio do pedido (PED-02, PED-03, PED-07, PED-10).
 * A chave de envio continua a mesma até o carrinho mudar: toque duplo ou reenvio depois
 * de uma falha de rede devolvem o mesmo pedido.
 */
export function EnvioPedido({ codigo, linhas, onProblemas, onEnviado }: Props) {
  const router = useRouter();
  const [enviando, iniciar] = useTransition();
  const [recusa, setRecusa] = useState<{ texto: string; aviso: boolean } | null>(null);
  const [observacao, setObservacao] = useState("");
  const chaveDeEnvio = useCarrinho((estado) => estado.chaveDeEnvio);
  const atualizarPrecos = useCarrinho((estado) => estado.atualizarPrecos);
  const registrar = useMeusPedidos((estado) => estado.registrar);
  const nomeGuardado = useMeusPedidos((estado) => estado.mesas[codigo]?.nome ?? "");
  const id = useId();
  const total = totalDoCarrinho(linhas);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    const nome = String(new FormData(evento.currentTarget).get("nome") ?? "").trim();
    const enviadas = linhas;
    const envio = {
      chave: chaveDeEnvio(codigo),
      nome,
      observacao: observacao.trim(),
      totalEsperado: totalDoCarrinho(enviadas),
      itens: itensParaEnvio(enviadas),
    };
    setRecusa(null);

    iniciar(async () => {
      let resultado: ResultadoEnvio;
      try {
        resultado = await enviarPedido(codigo, envio);
      } catch {
        resultado = { ok: false, erro: "falha" };
      }

      if (resultado.ok) {
        registrar(codigo, { numero: resultado.numero, codigo: resultado.codigo_cliente }, nome);
        onEnviado(resultado.numero);
        router.push(`/mesa/${codigo}/pedidos`);
        return;
      }

      if (resultado.erro === "preco_mudou") atualizarPrecos(codigo, resultado.precos);
      if (resultado.erro === "itens_indisponiveis" || resultado.erro === "escolhas_invalidas") {
        const problema: ProblemaDaLinha = resultado.erro === "itens_indisponiveis" ? "indisponivel" : "refazer";
        onProblemas(
          Object.fromEntries(
            resultado.indices.flatMap((i) => (enviadas[i] ? [[enviadas[i].chave, problema]] : [])),
          ),
        );
      }
      setRecusa({
        texto: mensagemDoEnvio(resultado, enviadas.map((l) => l.nome), new Date()),
        aviso: resultado.erro === "preco_mudou",
      });
    });
  }

  return (
    <form onSubmit={enviar} className="mt-6 space-y-5" aria-busy={enviando}>
      <div>
        <label htmlFor={`${id}-nome`} className="font-semibold text-creme">
          Seu nome <span className="font-normal text-fumaca">(opcional)</span>
        </label>
        <input
          id={`${id}-nome`}
          name="nome"
          type="text"
          autoComplete="given-name"
          maxLength={NOME_MAXIMO}
          defaultValue={nomeGuardado}
          aria-describedby={`${id}-nome-ajuda`}
          placeholder="Ex.: Ana"
          className={CAMPO}
        />
        <p id={`${id}-nome-ajuda`} className="mt-1.5 text-sm text-fumaca">
          Para o garçom saber de quem é o pedido.
          {modoDemo ? <span className="block text-ambar">Projeto demonstrativo: não use dados reais.</span> : null}
        </p>
      </div>

      <div>
        <label htmlFor={`${id}-obs`} className="flex items-baseline justify-between gap-3">
          <span className="font-semibold text-creme">
            Observação do pedido <span className="font-normal text-fumaca">(opcional)</span>
          </span>
          <span className="text-xs text-fumaca" aria-hidden>
            {observacao.length}/{OBSERVACAO_GERAL_MAXIMA}
          </span>
        </label>
        <textarea
          id={`${id}-obs`}
          name="observacao"
          autoComplete="off"
          rows={2}
          maxLength={OBSERVACAO_GERAL_MAXIMA}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          placeholder="Ex.: trazer as bebidas primeiro…"
          className={cn(CAMPO, "resize-none")}
        />
      </div>

      <div role="alert" className="empty:hidden">
        {recusa ? (
          <p
            className={cn(
              "flex gap-3 rounded-xl border px-4 py-3 text-sm text-pretty",
              recusa.aviso ? "border-ambar/40 bg-ambar/10 text-creme" : "border-destructive/50 bg-destructive/10 text-creme",
            )}
          >
            <CircleAlert className={cn("mt-0.5 size-5 shrink-0", recusa.aviso ? "text-ambar" : "text-destructive")} aria-hidden />
            {recusa.texto}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full justify-between px-6" aria-disabled={enviando}>
        {enviando ? (
          <span className="flex w-full items-center justify-center gap-2">
            <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
            Enviando…
          </span>
        ) : (
          <>
            <span>Enviar pedido</span>
            <span className="font-display text-2xl tabular-nums">{formatarPreco(total)}</span>
          </>
        )}
      </Button>
    </form>
  );
}
