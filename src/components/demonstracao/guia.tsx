"use client";

import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { DesenhoDoQr } from "@/components/painel/desenho-qr";
import { usePainel } from "@/components/painel/provedor-painel";
import { Button } from "@/components/ui/button";
import { linkDaMesa } from "@/lib/painel/qr";

const chaveDoGuia = (lojaId: string) => `brasa-guia-fechado-${lojaId}`;

/** Guia inicial da loja de teste (DEMO-07): o QR da Mesa 1 para o visitante pedir e ver chegar. */
export function GuiaDaLojaDeTeste() {
  const { loja, cliente } = usePainel();
  // O painel só aparece no navegador (DT-22): dá para ler o localStorage já na primeira renderização.
  const [fechado, setFechado] = useState(() => localStorage.getItem(chaveDoGuia(loja.id)) === "1");
  const [mesa, setMesa] = useState<{ nome: string; codigo: string } | null>(null);

  useEffect(() => {
    if (fechado) return;
    let ativo = true;
    void cliente
      .from("mesas")
      .select("nome, codigo")
      .eq("loja_id", loja.id)
      .eq("ativa", true)
      .order("ordem")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo && data) setMesa(data);
      });
    return () => {
      ativo = false;
    };
  }, [cliente, fechado, loja.id]);

  if (fechado) return null;

  function fechar() {
    localStorage.setItem(chaveDoGuia(loja.id), "1");
    setFechado(true);
    document.getElementById("conteudo")?.focus();
  }

  const link = mesa ? linkDaMesa(mesa.codigo, window.location.origin) : null;
  const nomeDaMesa = mesa?.nome ?? "Mesa 1";

  return (
    <section
      aria-labelledby="guia-titulo"
      className="relative mb-6 flex flex-col gap-5 overflow-hidden rounded-3xl border border-brasa/45 bg-[linear-gradient(120deg,#2a170d,#1b1410_60%)] p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-widest text-ambar uppercase">Comece por aqui</p>
        <h2 id="guia-titulo" className="titulo-letreiro mt-1 text-4xl text-balance text-creme">
          Faça um pedido e veja ele chegar aqui
        </h2>
        <ol className="mt-3 max-w-xl list-inside list-decimal space-y-1 text-pretty text-fumaca marker:font-semibold marker:text-creme">
          <li>
            {/* No celular, o visitante não consegue ler o QR da própria tela: o link faz o papel dele. */}
            <span className="sm:hidden">Abra a {nomeDaMesa} pelo link abaixo, como um cliente.</span>
            <span className="max-sm:hidden">Leia o QR code da {nomeDaMesa} com a câmera do celular.</span>
          </li>
          <li>Escolha um lanche e envie o pedido, como um cliente.</li>
          <li>O pedido aparece neste quadro na hora. Avance o status e acompanhe a mudança no celular.</li>
        </ol>
        <p className="mt-3 text-sm text-fumaca">
          Os pedidos que já estão no quadro são exemplos. Tudo o que você mudar fica só nesta loja de teste.
        </p>
        {link ? (
          <a
            href={link}
            target="_blank"
            rel="noopener"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold text-ambar underline underline-offset-4"
          >
            <span className="sm:hidden">Abrir a {nomeDaMesa} em outra aba</span>
            <span className="max-sm:hidden">Sem celular por perto? Abrir a {nomeDaMesa} em outra aba</span>
            <ExternalLink aria-hidden className="size-4" />
          </a>
        ) : null}
      </div>
      {link ? (
        <DesenhoDoQr link={link} className="size-44 self-center p-2 max-sm:hidden" />
      ) : (
        <div aria-hidden className="size-44 shrink-0 animate-pulse self-center rounded-xl bg-carvao-3 max-sm:hidden" />
      )}
      <Button variant="ghost" size="icon" onClick={fechar} className="absolute top-2 right-2" title="Fechar o guia">
        <X aria-hidden />
        <span className="sr-only">Fechar o guia</span>
      </Button>
    </section>
  );
}
