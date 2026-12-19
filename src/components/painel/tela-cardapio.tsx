"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ImageOff, Pencil, Plus } from "lucide-react";
import { FotoProduto } from "@/components/cardapio/foto-produto";
import { Button } from "@/components/ui/button";
import { formatarPreco } from "@/lib/dinheiro";
import {
  carregarCardapio,
  reordenar,
  tentar,
  type CardapioDoCadastro,
  type CategoriaDoCadastro,
  type ProdutoDoCadastro,
} from "@/lib/painel/cadastro";
import { mover } from "@/lib/painel/ordem";
import { cn } from "@/lib/utils";
import { CadastroDeAdicionais } from "./cadastro-adicionais";
import { BotoesDeOrdem, Chave, ConfirmarExclusao, estiloDoCampo, FalhaNoCadastro, ListaCarregando, TituloDaTela } from "./campos";
import { EditorDeProduto } from "./editor-produto";
import { usePainel, usePainelAberto } from "./provedor-painel";
import { useLeitura } from "./use-leitura";

type Aba = "produtos" | "adicionais";

/** Cardápio no painel: categorias, produtos e adicionais (PAIN-08 a PAIN-11). */
export function TelaCardapio() {
  return usePainelAberto() ? <Cardapio /> : <ListaCarregando />;
}

function Cardapio() {
  const { dados, falhou, recarregar } = useLeitura(carregarCardapio);
  const [aba, setAba] = useState<Aba>("produtos");
  const [editando, setEditando] = useState<{ produto: ProdutoDoCadastro | null; categoriaId: string } | null>(null);

  return (
    <>
      <TituloDaTela titulo="Cardápio">
        <div role="group" aria-label="O que editar" className="grid grid-cols-2 gap-1 rounded-full bg-carvao-2 p-1">
          {(
            [
              ["produtos", "Produtos"],
              ["adicionais", "Adicionais"],
            ] as const
          ).map(([valor, nome]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={aba === valor}
              onClick={() => setAba(valor)}
              className={cn(
                "min-h-10 rounded-full px-5 text-sm font-semibold",
                aba === valor ? "bg-creme text-carvao" : "text-fumaca hover:text-creme",
              )}
            >
              {nome}
            </button>
          ))}
        </div>
      </TituloDaTela>
      <p className="-mt-3 mb-6 max-w-2xl text-pretty text-fumaca">
        As mudanças aparecem no cardápio dos clientes na hora. Pedidos já feitos continuam com os nomes e preços da hora do
        pedido.
      </p>

      {!dados ? (
        falhou ? (
          <FalhaNoCadastro onTentarDeNovo={() => recarregar()} />
        ) : (
          <ListaCarregando />
        )
      ) : aba === "produtos" ? (
        <Produtos
          cardapio={dados}
          recarregar={recarregar}
          onEditar={(produto, categoriaId) => setEditando({ produto, categoriaId })}
        />
      ) : (
        <CadastroDeAdicionais grupos={dados.grupos} recarregar={recarregar} />
      )}

      {dados ? (
        <EditorDeProduto
          aberto={editando !== null}
          produto={editando?.produto ?? null}
          categoriaId={editando?.categoriaId ?? ""}
          cardapio={dados}
          onFechar={() => setEditando(null)}
          onSalvo={() => recarregar()}
        />
      ) : null}
    </>
  );
}

function Produtos({
  cardapio,
  recarregar,
  onEditar,
}: {
  cardapio: CardapioDoCadastro;
  recarregar: (focar?: string) => void;
  onEditar: (produto: ProdutoDoCadastro | null, categoriaId: string) => void;
}) {
  const { categorias } = cardapio;
  return (
    <div className="space-y-6">
      <NovaCategoria quantidade={categorias.length} recarregar={recarregar} />
      {categorias.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-fumaca">
          Crie a primeira categoria, como “Hambúrgueres” ou “Bebidas”.
        </p>
      ) : (
        <ol className="space-y-6">
          {categorias.map((categoria, i) => (
            <li key={categoria.id}>
              <BlocoDaCategoria
                categoria={categoria}
                categorias={categorias}
                primeira={i === 0}
                ultima={i === categorias.length - 1}
                recarregar={recarregar}
                onEditar={onEditar}
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function NovaCategoria({ quantidade, recarregar }: { quantidade: number; recarregar: (focar?: string) => void }) {
  const { cliente, loja, anunciar } = usePainel();
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function criar(evento: FormEvent) {
    evento.preventDefault();
    const limpo = nome.trim();
    if (!limpo) return setErro("Escreva o nome da categoria.");
    if (salvando) return;
    setSalvando(true);
    const problema = await tentar(
      cliente.from("categorias").insert({ loja_id: loja.id, nome: limpo, ordem: quantidade }),
      { repetido: "Já existe uma categoria com esse nome." },
    );
    setSalvando(false);
    setErro(problema);
    if (!problema) {
      setNome("");
      anunciar(`Categoria ${limpo} criada.`);
      recarregar();
    }
  }

  return (
    <form onSubmit={criar} className="flex flex-wrap items-start gap-3 rounded-2xl border border-border bg-carvao-2 p-4">
      <div className="min-w-56 flex-1">
        <label htmlFor="nova-categoria" className="block text-sm font-semibold text-creme">
          Nova categoria
        </label>
        <input
          id="nova-categoria"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={40}
          autoComplete="off"
          placeholder="Ex.: Sobremesas…"
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "nova-categoria-erro" : undefined}
          className={cn(estiloDoCampo, "mt-1.5")}
        />
        <p id="nova-categoria-erro" role="alert" className="mt-1 text-sm font-medium text-destructive empty:hidden">
          {erro}
        </p>
      </div>
      <Button type="submit" className="mt-7" aria-disabled={salvando}>
        <Plus aria-hidden />
        {salvando ? "Criando…" : "Criar categoria"}
      </Button>
    </form>
  );
}

function BlocoDaCategoria({
  categoria,
  categorias,
  primeira,
  ultima,
  recarregar,
  onEditar,
}: {
  categoria: CategoriaDoCadastro;
  categorias: CategoriaDoCadastro[];
  primeira: boolean;
  ultima: boolean;
  recarregar: (focar?: string) => void;
  onEditar: (produto: ProdutoDoCadastro | null, categoriaId: string) => void;
}) {
  const { cliente, avisar, anunciar } = usePainel();
  const [renomeando, setRenomeando] = useState(false);
  const idTitulo = `categoria-${categoria.id}`;

  async function mudar(campos: { visivel?: boolean; nome?: string }) {
    const problema = await tentar(cliente.from("categorias").update(campos).eq("id", categoria.id), {
      repetido: "Já existe uma categoria com esse nome.",
    });
    if (problema) avisar(problema, "erro");
    recarregar();
    return problema;
  }

  return (
    <section
      aria-labelledby={idTitulo}
      className={cn("rounded-3xl border border-border bg-carvao-2/60 p-4 sm:p-5", !categoria.visivel && "border-dashed")}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {renomeando ? (
          <Renomear
            nomeAtual={categoria.nome}
            rotulo="Nome da categoria"
            maximo={40}
            onSalvar={async (nome) => {
              const problema = await mudar({ nome });
              if (!problema) setRenomeando(false);
              return problema;
            }}
            onCancelar={() => setRenomeando(false)}
            focarAoSair={`[data-renomear="${categoria.id}"]`}
          />
        ) : (
          <h2 id={idTitulo} className="titulo-letreiro mr-auto text-3xl text-creme">
            {categoria.nome}
            {categoria.visivel ? null : <span className="ml-2 align-middle font-sans text-sm font-semibold text-fumaca normal-case">(oculta)</span>}
          </h2>
        )}
        <div className="flex flex-wrap items-center gap-1">
          <Chave
            ligada={categoria.visivel}
            onMudar={(visivel) => void mudar({ visivel })}
            rotulo={`Mostrar a categoria ${categoria.nome} no cardápio`}
            textoLigada="Visível"
            textoDesligada="Oculta"
            tom="aberto"
          />
          {renomeando ? null : (
            <Button
              variant="ghost"
              size="sm"
              data-renomear={categoria.id}
              onClick={() => setRenomeando(true)}
              aria-label={`Renomear a categoria ${categoria.nome}`}
            >
              Renomear
            </Button>
          )}
          <BotoesDeOrdem
            nome={`a categoria ${categoria.nome}`}
            primeiro={primeira}
            ultimo={ultima}
            onMover={async (direcao) => {
              const problema = await reordenar(cliente, "categorias", mover(categorias, categoria.id, direcao));
              if (problema) avisar(problema, "erro");
              recarregar(`[data-mover="categoria-${categoria.id}-${direcao}"]`);
            }}
            chave={`categoria-${categoria.id}`}
          />
          <ConfirmarExclusao
            titulo={`Excluir ${categoria.nome}?`}
            rotuloDoGatilho={`Excluir a categoria ${categoria.nome}`}
            rotuloDoBotao="Excluir categoria"
            descricao={
              categoria.produtos.length > 0 ? (
                <p>
                  Esta categoria tem {categoria.produtos.length === 1 ? "1 produto" : `${categoria.produtos.length} produtos`}.
                  Mova os produtos para outra categoria ou exclua-os antes.
                </p>
              ) : (
                <p>A categoria sai do cardápio. Isso não pode ser desfeito.</p>
              )
            }
            onConfirmar={async () => {
              const problema = await tentar(cliente.from("categorias").delete().eq("id", categoria.id), {
                emUso: "A categoria ainda tem produtos. Mova os produtos para outra categoria ou exclua-os antes.",
              });
              if (!problema) {
                anunciar(`Categoria ${categoria.nome} excluída.`);
                recarregar();
              }
              return problema;
            }}
          />
        </div>
      </header>

      {categoria.produtos.length === 0 ? (
        <p className="mt-3 text-sm text-fumaca">Nenhum produto nesta categoria.</p>
      ) : (
        <ol className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-carvao-2">
          {categoria.produtos.map((produto, i) => (
            <LinhaDoProduto
              key={produto.id}
              produto={produto}
              lista={categoria.produtos}
              primeiro={i === 0}
              ultimo={i === categoria.produtos.length - 1}
              recarregar={recarregar}
              onEditar={() => onEditar(produto, categoria.id)}
            />
          ))}
        </ol>
      )}
      <Button variant="outline" size="sm" className="mt-4" onClick={() => onEditar(null, categoria.id)}>
        <Plus aria-hidden />
        Novo produto<span className="sr-only"> em {categoria.nome}</span>
      </Button>
    </section>
  );
}

function LinhaDoProduto({
  produto,
  lista,
  primeiro,
  ultimo,
  recarregar,
  onEditar,
}: {
  produto: ProdutoDoCadastro;
  lista: ProdutoDoCadastro[];
  primeiro: boolean;
  ultimo: boolean;
  recarregar: (focar?: string) => void;
  onEditar: () => void;
}) {
  const { cliente, avisar, anunciar } = usePainel();

  async function mudar(campos: { esgotado?: boolean; visivel?: boolean }, aviso: string) {
    const problema = await tentar(cliente.from("produtos").update(campos).eq("id", produto.id));
    if (problema) avisar(problema, "erro");
    else anunciar(aviso);
    recarregar();
  }

  return (
    <li className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 px-3 py-3 sm:px-4", !produto.visivel && "bg-carvao/50")}>
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-carvao-3">
        {produto.foto_path ? (
          <FotoProduto caminho={produto.foto_path} sizes="56px" />
        ) : (
          <ImageOff aria-hidden className="absolute inset-0 m-auto size-5 text-fumaca" />
        )}
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <p className={cn("font-semibold text-creme", !produto.visivel && "text-fumaca")}>{produto.nome}</p>
        <p className="text-sm text-fumaca">
          <span className="text-creme tabular-nums">{formatarPreco(produto.preco_centavos)}</span>
          {produto.grupos.length > 0
            ? ` · ${produto.grupos.length === 1 ? "1 grupo de adicionais" : `${produto.grupos.length} grupos de adicionais`}`
            : ""}
          {produto.foto_path ? "" : " · sem foto"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Chave
          ligada={produto.esgotado}
          onMudar={(esgotado) => void mudar({ esgotado }, `${produto.nome}: ${esgotado ? "esgotado" : "disponível"}.`)}
          rotulo={`Esgotado: ${produto.nome}`}
          textoLigada="Esgotado"
          textoDesligada="Disponível"
        />
        <Chave
          ligada={produto.visivel}
          onMudar={(visivel) => void mudar({ visivel }, `${produto.nome}: ${visivel ? "visível" : "oculto"}.`)}
          rotulo={`Mostrar ${produto.nome} no cardápio`}
          textoLigada="Visível"
          textoDesligada="Oculto"
          tom="aberto"
        />
        <BotoesDeOrdem
          nome={produto.nome}
          primeiro={primeiro}
          ultimo={ultimo}
          chave={`produto-${produto.id}`}
          onMover={async (direcao) => {
            const problema = await reordenar(cliente, "produtos", mover(lista, produto.id, direcao));
            if (problema) avisar(problema, "erro");
            recarregar(`[data-mover="produto-${produto.id}-${direcao}"]`);
          }}
        />
        <Button variant="secondary" size="sm" onClick={onEditar} aria-label={`Editar ${produto.nome}`}>
          <Pencil aria-hidden className="size-4" />
          Editar
        </Button>
      </div>
    </li>
  );
}

/** Troca o nome no lugar (categoria, mesa). `onSalvar` devolve a mensagem de erro, ou null. */
export function Renomear({
  nomeAtual,
  rotulo,
  maximo,
  onSalvar,
  onCancelar,
  focarAoSair,
}: {
  nomeAtual: string;
  rotulo: string;
  maximo: number;
  /** Seletor do botão "Renomear", que volta a aparecer quando o formulário fecha. */
  focarAoSair: string;
  onSalvar: (nome: string) => Promise<string | null>;
  onCancelar: () => void;
}) {
  const [nome, setNome] = useState(nomeAtual);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Ao salvar ou cancelar, o campo some: o foco volta para o botão "Renomear".
  useEffect(
    () => () => {
      window.setTimeout(() => {
        if (document.activeElement === document.body) document.querySelector<HTMLElement>(focarAoSair)?.focus();
      }, 0);
    },
    [focarAoSair],
  );

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const limpo = nome.trim();
    if (!limpo) return setErro("O nome não pode ficar vazio.");
    if (limpo === nomeAtual) return onCancelar();
    setSalvando(true);
    const problema = await onSalvar(limpo);
    setSalvando(false);
    setErro(problema);
  }

  return (
    <form onSubmit={salvar} className="mr-auto flex flex-wrap items-start gap-2">
      <div>
        <label className="sr-only" htmlFor={`renomear-${nomeAtual}`}>
          {rotulo}
        </label>
        <input
          id={`renomear-${nomeAtual}`}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onCancelar()}
          maxLength={maximo}
          autoComplete="off"
          // Abre direto no campo: foi um clique em "Renomear".
          autoFocus
          aria-invalid={erro ? true : undefined}
          className={cn(estiloDoCampo, "w-64")}
        />
        <p role="alert" className="mt-1 text-sm font-medium text-destructive empty:hidden">
          {erro}
        </p>
      </div>
      <Button type="submit" size="sm" className="min-h-11" aria-disabled={salvando}>
        {salvando ? "Salvando…" : "Salvar"}
      </Button>
      <Button type="button" size="sm" variant="ghost" className="min-h-11" onClick={onCancelar}>
        Cancelar
      </Button>
    </form>
  );
}
