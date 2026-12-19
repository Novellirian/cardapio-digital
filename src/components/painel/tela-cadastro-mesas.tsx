"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { modoDemo } from "@/lib/ambiente";
import { carregarMesas, reordenar, tentar, type MesaDoCadastro } from "@/lib/painel/cadastro";
import { htmlDaFolhaDeQr } from "@/lib/painel/folha-qr";
import { imprimir } from "@/lib/painel/impressao";
import { mover } from "@/lib/painel/ordem";
import { desenhoDoQr, linkDaMesa } from "@/lib/painel/qr";
import { cn } from "@/lib/utils";
import { BotoesDeOrdem, Chave, ConfirmarExclusao, estiloDoCampo, FalhaNoCadastro, ListaCarregando, TituloDaTela } from "./campos";
import { usePainel, usePainelAberto } from "./provedor-painel";
import { Renomear } from "./tela-cardapio";
import { useLeitura } from "./use-leitura";

type Recarregar = (focar?: string) => void;

const NOME_REPETIDO = { repetido: "Já existe uma mesa com esse nome." };

/** Cadastro das mesas e dos QR codes (MESA-01 a MESA-05). */
export function TelaCadastroMesas() {
  return usePainelAberto() ? <CadastroMesas /> : <ListaCarregando />;
}

function CadastroMesas() {
  const painel = usePainel();
  const { loja } = painel;
  const leitura = useLeitura(carregarMesas);
  const { dados: mesas, falhou } = leitura;
  // A tela "Mesas" usa os dados do painel, que não acompanham o cadastro em tempo real: relê os dois.
  const recarregar: Recarregar = (focar) => {
    leitura.recarregar(focar);
    void painel.recarregar();
  };
  const ativas = mesas?.filter((m) => m.ativa) ?? [];

  function imprimirFolha(lista: MesaDoCadastro[]) {
    const origem = window.location.origin;
    imprimir(
      htmlDaFolhaDeQr(
        loja.nome,
        lista.map((m) => ({ nome: m.nome, link: linkDaMesa(m.codigo, origem) })),
        modoDemo,
      ),
    );
  }

  return (
    <>
      <Link
        href="/painel/mesas"
        className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-fumaca hover:text-creme"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Voltar para as mesas
      </Link>
      <TituloDaTela titulo="Cadastro de mesas">
        <Button variant="outline" onClick={() => ativas.length > 0 && imprimirFolha(ativas)} aria-disabled={ativas.length === 0} disabled={!mesas}>
          <Printer aria-hidden />
          Imprimir QR codes das mesas ativas
        </Button>
      </TituloDaTela>
      <p className="-mt-3 mb-6 max-w-2xl text-pretty text-fumaca">
        Cada mesa tem um QR code próprio: imprima, recorte e cole na mesa. Se alguém fotografar ou levar um QR, gere um novo
        para a mesa e o antigo para de funcionar na hora.
      </p>

      {!mesas ? (
        falhou ? (
          <FalhaNoCadastro onTentarDeNovo={() => recarregar()} />
        ) : (
          <ListaCarregando />
        )
      ) : (
        <div className="space-y-5">
          <NovaMesa quantidade={mesas.length} recarregar={recarregar} />
          {mesas.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-fumaca">
              Nenhuma mesa cadastrada ainda.
            </p>
          ) : (
            <ol className="grid gap-4 lg:grid-cols-2">
              {mesas.map((mesa, i) => (
                <li key={mesa.id}>
                  <CartaoDaMesa
                    mesa={mesa}
                    mesas={mesas}
                    primeira={i === 0}
                    ultima={i === mesas.length - 1}
                    recarregar={recarregar}
                    onImprimir={() => imprimirFolha([mesa])}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </>
  );
}

function NovaMesa({ quantidade, recarregar }: { quantidade: number; recarregar: Recarregar }) {
  const { cliente, loja, anunciar } = usePainel();
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    const limpo = nome.trim();
    if (!limpo) return setErro("Escreva o nome da mesa.");
    if (salvando) return;
    setSalvando(true);
    const problema = await tentar(
      cliente.from("mesas").insert({ loja_id: loja.id, nome: limpo, ordem: quantidade }),
      NOME_REPETIDO,
    );
    setSalvando(false);
    setErro(problema);
    if (!problema) {
      setNome("");
      anunciar(`${limpo} cadastrada, com um QR code novo.`);
      recarregar();
    }
  }

  return (
    <form onSubmit={criar} className="flex flex-wrap items-start gap-3 rounded-2xl border border-border bg-carvao-2 p-4">
      <div className="min-w-56 flex-1">
        <label htmlFor="nova-mesa" className="block text-sm font-semibold text-creme">
          Nova mesa
        </label>
        <input
          id="nova-mesa"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={20}
          autoComplete="off"
          placeholder={`Ex.: Mesa ${quantidade + 1}…`}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "nova-mesa-erro" : undefined}
          className={cn(estiloDoCampo, "mt-1.5")}
        />
        <p id="nova-mesa-erro" role="alert" className="mt-1 text-sm font-medium text-destructive empty:hidden">
          {erro}
        </p>
      </div>
      <Button type="submit" className="mt-7" aria-disabled={salvando}>
        <Plus aria-hidden />
        {salvando ? "Cadastrando…" : "Cadastrar mesa"}
      </Button>
    </form>
  );
}

/** Miniatura do QR na tela; o da folha impressa sai maior. */
function MiniaturaDoQr({ link }: { link: string }) {
  const { tamanho, caminho } = desenhoDoQr(link);
  return (
    <svg
      viewBox={`0 0 ${tamanho} ${tamanho}`}
      shapeRendering="crispEdges"
      aria-hidden
      className="size-24 shrink-0 rounded-xl bg-white p-1 sm:size-28"
    >
      <path d={caminho} fill="#000" />
    </svg>
  );
}

function CartaoDaMesa({
  mesa,
  mesas,
  primeira,
  ultima,
  recarregar,
  onImprimir,
}: {
  mesa: MesaDoCadastro;
  mesas: MesaDoCadastro[];
  primeira: boolean;
  ultima: boolean;
  recarregar: Recarregar;
  onImprimir: () => void;
}) {
  const { cliente, avisar, anunciar } = usePainel();
  const [renomeando, setRenomeando] = useState(false);
  const idTitulo = `mesa-${mesa.id}`;
  const link = linkDaMesa(mesa.codigo, window.location.origin);

  async function mudar(campos: { nome?: string; ativa?: boolean }) {
    const problema = await tentar(cliente.from("mesas").update(campos).eq("id", mesa.id), NOME_REPETIDO);
    if (problema) avisar(problema, "erro");
    else if (campos.ativa !== undefined) {
      anunciar(campos.ativa ? `${mesa.nome} reativada.` : `${mesa.nome} desativada: o QR dela não abre mais o cardápio.`);
    }
    recarregar();
    return problema;
  }

  return (
    <section
      aria-labelledby={idTitulo}
      className={cn(
        "flex h-full flex-wrap gap-4 rounded-3xl border border-border bg-carvao-2/60 p-4 sm:flex-nowrap sm:p-5",
        !mesa.ativa && "border-dashed",
      )}
    >
      <div className={cn(!mesa.ativa && "opacity-40")}>
        <MiniaturaDoQr link={link} />
      </div>
      <div className="min-w-0 flex-1 basis-48">
        {renomeando ? (
          <Renomear
            nomeAtual={mesa.nome}
            rotulo="Nome da mesa"
            maximo={20}
            onSalvar={async (nome) => {
              const problema = await mudar({ nome });
              if (!problema) setRenomeando(false);
              return problema;
            }}
            onCancelar={() => setRenomeando(false)}
            focarAoSair={`[data-renomear="${mesa.id}"]`}
          />
        ) : (
          <h2 id={idTitulo} className="titulo-letreiro text-3xl text-creme">
            {mesa.nome}
            {mesa.ativa ? null : (
              <span className="ml-2 align-middle font-sans text-sm font-semibold text-fumaca normal-case">(desativada)</span>
            )}
          </h2>
        )}
        <p className="mt-0.5 truncate text-xs text-fumaca" title={link}>
          <span className="sr-only">Endereço do QR code: </span>
          {link.replace(/^https?:\/\//, "")}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1">
          <Chave
            ligada={mesa.ativa}
            onMudar={(ativa) => void mudar({ ativa })}
            rotulo={`${mesa.nome} ativa`}
            textoLigada="Ativa"
            textoDesligada="Desativada"
            tom="aberto"
          />
          <BotoesDeOrdem
            nome={mesa.nome}
            primeiro={primeira}
            ultimo={ultima}
            chave={`mesa-${mesa.id}`}
            onMover={async (direcao) => {
              const problema = await reordenar(cliente, "mesas", mover(mesas, mesa.id, direcao));
              if (problema) avisar(problema, "erro");
              recarregar(`[data-mover="mesa-${mesa.id}-${direcao}"]`);
            }}
          />
          {renomeando ? null : (
            <Button
              variant="ghost"
              size="sm"
              data-renomear={mesa.id}
              onClick={() => setRenomeando(true)}
              aria-label={`Renomear a ${mesa.nome}`}
            >
              Renomear
            </Button>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onImprimir} aria-label={`Imprimir o QR code da ${mesa.nome}`}>
            <Printer aria-hidden />
            Imprimir QR
          </Button>
          <ConfirmarExclusao
            titulo={`Novo QR code para a ${mesa.nome}?`}
            textoDoGatilho="Gerar novo QR"
            rotuloDoGatilho={`Gerar novo QR code para a ${mesa.nome}`}
            rotuloDoBotao="Gerar novo QR code"
            textoEnquanto="Gerando…"
            itemSome={false}
            classeDoGatilho="text-creme hover:bg-creme/8"
            descricao={
              <p>
                O QR code que está hoje na mesa para de funcionar na hora. Depois, imprima o novo e troque a etiqueta. A conta
                aberta da mesa continua igual.
              </p>
            }
            onConfirmar={async () => {
              try {
                const { data, error } = await cliente.rpc("gerar_novo_codigo_mesa", { p_mesa_id: mesa.id });
                const resultado = data as { ok?: boolean } | null;
                if (error || !resultado?.ok) return "Não foi possível gerar o novo QR code agora. Tente de novo.";
              } catch {
                return "Não foi possível gerar o novo QR code agora. Confira a internet e tente de novo.";
              }
              avisar(`QR code da ${mesa.nome} trocado. Imprima o novo e cole na mesa.`);
              recarregar();
              return null;
            }}
          />
          <ConfirmarExclusao
            titulo={`Excluir a ${mesa.nome}?`}
            rotuloDoGatilho={`Excluir a ${mesa.nome}`}
            rotuloDoBotao="Excluir mesa"
            descricao={
              <p>
                A mesa e o QR code dela deixam de existir. Mesa que já teve contas não pode ser excluída: nesse caso, desative.
              </p>
            }
            onConfirmar={async () => {
              const problema = await tentar(cliente.from("mesas").delete().eq("id", mesa.id), {
                emUso: "Esta mesa já teve contas, por isso fica no histórico. Desative a mesa para tirar do uso.",
              });
              if (!problema) {
                anunciar(`${mesa.nome} excluída.`);
                recarregar();
              }
              return problema;
            }}
          />
        </div>
      </div>
    </section>
  );
}
