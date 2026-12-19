"use client";

import { useState } from "react";
import Link from "next/link";
import { BellRing, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { atenderChamado } from "@/lib/painel/consultas";
import { textoDoChamado } from "@/lib/painel/mensagens";
import type { ChamadoDoPainel } from "@/lib/painel/tipos";
import { textoHaQuanto } from "@/lib/pedidos/mensagens";
import { cn } from "@/lib/utils";
import { usePainel } from "./provedor-painel";

/** Botão "Atendido" de um chamado (CHAM-05). */
export function BotaoAtendido({ chamado, className }: { chamado: ChamadoDoPainel; className?: string }) {
  const { cliente, recarregar, anunciar, avisar } = usePainel();
  const [salvando, setSalvando] = useState(false);

  async function atender() {
    if (salvando) return;
    setSalvando(true);
    const ok = await atenderChamado(cliente, chamado.id);
    setSalvando(false);
    if (ok) anunciar(`Chamado da ${chamado.mesa} atendido.`);
    else avisar("Não foi possível salvar agora. Confira a internet e tente de novo.", "erro");
    void recarregar();
  }

  return (
    <Button size="sm" variant="secondary" aria-disabled={salvando} onClick={atender} className={className}>
      {salvando ? "Salvando…" : "Atendido"}
      <span className="sr-only">: {chamado.mesa}</span>
    </Button>
  );
}

/** Chamados abertos no alto do quadro de pedidos (CHAM-01, CHAM-02). */
export function FaixaChamados({ chamados, agora }: { chamados: ChamadoDoPainel[]; agora: number }) {
  if (chamados.length === 0) return null;
  return (
    <section aria-labelledby="chamados-titulo" className="mb-6">
      <h2 id="chamados-titulo" className="sr-only">
        Chamados das mesas
      </h2>
      <ul className="flex flex-wrap gap-3">
        {chamados.map((chamado) => {
          const conta = chamado.tipo === "conta";
          const Icone = conta ? Receipt : BellRing;
          return (
            <li
              key={chamado.id}
              className={cn(
                "entrada flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border px-4 py-3",
                conta ? "border-brasa/50 bg-[#2a1810]" : "border-ambar/45 bg-[#2a2012]",
              )}
            >
              <Icone aria-hidden className={cn("size-6 shrink-0", conta ? "text-brasa" : "text-ambar motion-safe:animate-[pulsar_1.6s_ease-in-out_infinite]")} />
              <p className="min-w-0 flex-1">
                <strong className="titulo-letreiro block text-2xl leading-none text-creme">{chamado.mesa}</strong>
                <span className="text-sm text-creme">{textoDoChamado(chamado)}</span>
                <span className="text-sm text-fumaca"> · {textoHaQuanto(agora > 0 ? agora - Date.parse(chamado.criado_em) : 0)}</span>
              </p>
              {conta ? (
                <Button asChild size="sm">
                  <Link href="/painel/mesas">
                    Ver a conta<span className="sr-only"> da {chamado.mesa}</span>
                  </Link>
                </Button>
              ) : (
                <BotaoAtendido chamado={chamado} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
