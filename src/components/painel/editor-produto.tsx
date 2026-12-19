"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { ImagePlus, X } from "lucide-react";
import { FotoProduto } from "@/components/cardapio/foto-produto";
import { Button } from "@/components/ui/button";
import { textoDaRegra } from "@/lib/cardapio/adicionais";
import { gerarChave } from "@/lib/chave";
import { formatarPreco, precoParaCampo } from "@/lib/dinheiro";
import { mensagemDoErro, tentar, type CardapioDoCadastro, type ProdutoDoCadastro } from "@/lib/painel/cadastro";
import { problemaDoArquivo, reduzirFoto, TAMANHO_MAXIMO } from "@/lib/painel/foto";
import { centavosDoTexto } from "@/lib/pedidos/mensagens";
import { cn } from "@/lib/utils";
import { BotoesDeOrdem, Campo, ConfirmarExclusao, estiloDoCampo } from "./campos";
import { usePainel } from "./provedor-painel";

type Props = {
  aberto: boolean;
  /** null para um produto novo. */
  produto: ProdutoDoCadastro | null;
  categoriaId: string;
  cardapio: CardapioDoCadastro;
  onFechar: () => void;
  onSalvo: () => void;
};

/** Criar e editar produto: dados, foto reduzida no navegador e grupos de adicionais (CARD-03 a CARD-05, PAIN-11). */
export function EditorDeProduto({ aberto, produto, categoriaId, cardapio, onFechar, onSalvo }: Props) {
  // Sem gatilho do Radix: o foco volta à mão para o botão que abriu o editor.
  const origem = useRef<Element | null>(null);
  return (
    <Dialog.Root open={aberto} onOpenChange={(abrir) => !abrir && onFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/65 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            origem.current = document.activeElement;
          }}
          onCloseAutoFocus={(evento) => {
            evento.preventDefault();
            // Produto excluído: o botão "Editar" sumiu junto.
            if (origem.current instanceof HTMLElement && origem.current.isConnected) origem.current.focus();
            else document.getElementById("conteudo")?.focus();
          }}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-carvao-2 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right-8 data-[state=open]:fade-in-0"
        >
          {aberto ? (
            <Formulario
              key={produto?.id ?? `novo-${categoriaId}`}
              produto={produto}
              categoriaId={categoriaId}
              cardapio={cardapio}
              onFechar={onFechar}
              onSalvo={onSalvo}
            />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type FotoEscolhida = { tipo: "atual" } | { tipo: "nenhuma" } | { tipo: "nova"; arquivo: Blob; previa: string };

function Formulario({ produto, categoriaId, cardapio, onFechar, onSalvo }: Omit<Props, "aberto">) {
  const { cliente, loja, anunciar } = usePainel();
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [preco, setPreco] = useState(produto ? precoParaCampo(produto.preco_centavos) : "");
  const [categoria, setCategoria] = useState(produto?.categoria_id ?? categoriaId);
  const [visivel, setVisivel] = useState(produto?.visivel ?? true);
  const [esgotado, setEsgotado] = useState(produto?.esgotado ?? false);
  const [grupos, setGrupos] = useState<string[]>(produto?.grupos ?? []);
  const [foto, setFoto] = useState<FotoEscolhida>(produto?.foto_path ? { tipo: "atual" } : { tipo: "nenhuma" });
  const [reduzindo, setReduzindo] = useState(false);
  const [erros, setErros] = useState<{ nome?: string; preco?: string; foto?: string; geral?: string }>({});
  const [salvando, setSalvando] = useState(false);
  const idDescricao = useId();
  const resumoDeErros = useRef<HTMLParagraphElement>(null);

  // Libera a prévia da foto escolhida quando ela muda ou o editor fecha.
  useEffect(() => {
    if (foto.tipo !== "nova") return;
    return () => URL.revokeObjectURL(foto.previa);
  }, [foto]);

  async function escolherFoto(arquivo: File | undefined) {
    if (!arquivo) return;
    const problema = problemaDoArquivo(arquivo);
    if (problema) return setErros((e) => ({ ...e, foto: problema }));
    setReduzindo(true);
    try {
      const reduzida = await reduzirFoto(arquivo);
      if (reduzida.size > TAMANHO_MAXIMO) {
        setErros((e) => ({ ...e, foto: "Mesmo reduzida, a foto passou de 2 MB. Escolha outra." }));
      } else {
        setFoto({ tipo: "nova", arquivo: reduzida, previa: URL.createObjectURL(reduzida) });
        setErros((e) => ({ ...e, foto: undefined }));
      }
    } catch {
      setErros((e) => ({ ...e, foto: "Não foi possível abrir esta foto. Tente outra." }));
    } finally {
      setReduzindo(false);
    }
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (salvando || reduzindo) return;
    const centavos = centavosDoTexto(preco);
    const novosErros: typeof erros = {};
    if (!nome.trim()) novosErros.nome = "Escreva o nome do produto.";
    if (centavos === null || centavos < 1) novosErros.preco = "Escreva o preço, por exemplo 32,90.";
    else if (centavos > 999_999) novosErros.preco = "O preço pode ir até R$ 9.999,99.";
    setErros(novosErros);
    if (novosErros.nome || novosErros.preco) {
      window.setTimeout(() => document.querySelector<HTMLElement>("[data-editor-produto] [aria-invalid=true]")?.focus(), 0);
      return;
    }

    setSalvando(true);
    let caminhoNovo: string | null = null;
    if (foto.tipo === "nova") {
      caminhoNovo = `${loja.id}/${gerarChave()}.webp`;
      const { error } = await cliente.storage
        .from("fotos")
        .upload(caminhoNovo, foto.arquivo, { contentType: "image/webp", cacheControl: "31536000" });
      if (error) {
        setSalvando(false);
        setErros({ foto: "Não foi possível enviar a foto. Confira a internet e tente de novo." });
        return;
      }
    }

    const fotoPath = foto.tipo === "nova" ? caminhoNovo : foto.tipo === "nenhuma" ? null : (produto?.foto_path ?? null);
    const mudouDeCategoria = !produto || produto.categoria_id !== categoria;
    const campos = {
      nome: nome.trim(),
      descricao: descricao.trim() || null,
      preco_centavos: centavos!,
      categoria_id: categoria,
      foto_path: fotoPath,
      visivel,
      esgotado,
      ...(mudouDeCategoria
        ? { ordem: cardapio.categorias.find((c) => c.id === categoria)?.produtos.length ?? 0 }
        : {}),
    };

    let produtoId = produto?.id ?? null;
    let problema: string | null;
    if (produto) {
      problema = await tentar(cliente.from("produtos").update(campos).eq("id", produto.id));
    } else {
      const resposta = await cliente.from("produtos").insert({ ...campos, loja_id: loja.id }).select("id").single();
      problema = resposta.error ? mensagemDoErro(resposta.error) : null;
      produtoId = resposta.data?.id ?? null;
    }
    const gruposMudaram = !produto || produto.grupos.join() !== grupos.join();
    if (!problema && produtoId && gruposMudaram) {
      problema = await tentar(cliente.rpc("definir_grupos_do_produto", { p_produto_id: produtoId, p_grupos: grupos }));
    }

    if (problema) {
      // A foto nova não ficou em uso.
      if (caminhoNovo && !produtoId) void cliente.storage.from("fotos").remove([caminhoNovo]);
      setSalvando(false);
      setErros({ geral: problema });
      window.setTimeout(() => resumoDeErros.current?.focus(), 0);
      return;
    }

    // A foto antiga sai do armazenamento (as da loja modelo são arquivos do site e ficam).
    const antiga = produto?.foto_path;
    if (antiga && antiga !== fotoPath && !antiga.startsWith("modelo/")) {
      void cliente.storage.from("fotos").remove([antiga]);
    }
    anunciar(produto ? `${campos.nome} salvo.` : `${campos.nome} criado.`);
    onSalvo();
    onFechar();
  }

  const selecionados = grupos
    .map((id) => cardapio.grupos.find((g) => g.id === id))
    .filter((g): g is CardapioDoCadastro["grupos"][number] => Boolean(g));
  const outros = cardapio.grupos.filter((g) => !grupos.includes(g.id));

  return (
    <form onSubmit={salvar} noValidate className="flex min-h-0 flex-1 flex-col" data-editor-produto>
      <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <Dialog.Title className="titulo-letreiro text-4xl text-creme">
          {produto ? "Editar produto" : "Novo produto"}
        </Dialog.Title>
        <Dialog.Close asChild>
          <Button type="button" variant="ghost" size="icon" className="-mr-2">
            <X aria-hidden />
            <span className="sr-only">Fechar sem salvar</span>
          </Button>
        </Dialog.Close>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
        <p ref={resumoDeErros} tabIndex={-1} role="alert" className="rounded-xl border border-destructive/40 bg-[#2a1512] px-4 py-3 text-sm text-creme outline-none empty:hidden">
          {erros.geral}
        </p>

        <Campo
          rotulo="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={60}
          autoComplete="off"
          erro={erros.nome}
        />

        <div>
          <label htmlFor={idDescricao} className="block text-sm font-semibold text-creme">
            Descrição <span className="font-normal text-fumaca">(opcional)</span>
          </label>
          <textarea
            id={idDescricao}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={300}
            rows={3}
            className={cn(estiloDoCampo, "mt-1.5 h-auto py-2.5")}
          />
          <p className="mt-1 text-right text-xs text-fumaca tabular-nums">{descricao.length}/300</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            rotulo="Preço (R$)"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            placeholder="32,90"
            erro={erros.preco}
          />
          <div>
            <label htmlFor="produto-categoria" className="block text-sm font-semibold text-creme">
              Categoria
            </label>
            <select
              id="produto-categoria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className={cn(estiloDoCampo, "mt-1.5 bg-carvao")}
            >
              {cardapio.categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-creme">Foto <span className="font-normal text-fumaca">(opcional)</span></legend>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="relative aspect-[4/3] w-36 shrink-0 overflow-hidden rounded-xl border border-border bg-carvao-3">
              {foto.tipo === "nova" ? (
                <Image src={foto.previa} alt="" fill unoptimized className="object-cover" />
              ) : foto.tipo === "atual" && produto?.foto_path ? (
                <FotoProduto caminho={produto.foto_path} sizes="144px" />
              ) : (
                <span className="absolute inset-0 grid place-items-center text-xs text-fumaca">Sem foto</span>
              )}
            </div>
            <div className="flex flex-col items-start gap-2">
              <label className="relative inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-creme/25 px-4 text-sm font-semibold text-creme focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-ring hover:bg-creme/5">
                <ImagePlus aria-hidden className="size-4" />
                {reduzindo ? "Preparando a foto…" : foto.tipo === "nenhuma" ? "Escolher foto" : "Trocar foto"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-describedby="foto-dica"
                  onChange={(e) => {
                    void escolherFoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {foto.tipo !== "nenhuma" ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setFoto({ tipo: "nenhuma" })}>
                  Remover foto
                </Button>
              ) : null}
            </div>
          </div>
          <p id="foto-dica" className="mt-2 text-xs text-fumaca">
            JPG, PNG ou WebP. A foto é reduzida antes do envio, sem perder a qualidade na tela.
          </p>
          {erros.foto ? (
            <p role="alert" className="mt-1 text-sm font-medium text-destructive">
              {erros.foto}
            </p>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-creme">Grupos de adicionais</legend>
          {cardapio.grupos.length === 0 ? (
            <p className="mt-2 text-sm text-fumaca">Nenhum grupo cadastrado. Crie grupos na aba “Adicionais”.</p>
          ) : (
            <>
              <p className="mt-1 text-xs text-fumaca">Os grupos marcados aparecem no produto nesta ordem.</p>
              <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                {selecionados.map((grupo, i) => (
                  <li key={grupo.id} className="flex items-center gap-2 py-1 pr-2 pl-3">
                    <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked
                        onChange={() => setGrupos((g) => g.filter((id) => id !== grupo.id))}
                        className="size-4 accent-brasa"
                      />
                      <span className="text-creme">
                        {grupo.nome} <span className="text-sm text-fumaca">· {textoDaRegra(grupo)}</span>
                      </span>
                    </label>
                    <BotoesDeOrdem
                      nome={`o grupo ${grupo.nome}`}
                      primeiro={i === 0}
                      ultimo={i === selecionados.length - 1}
                      chave={`grupo-no-produto-${grupo.id}`}
                      onMover={(direcao) =>
                        setGrupos((g) => {
                          const ids = [...g];
                          const de = ids.indexOf(grupo.id);
                          const para = direcao === "subir" ? de - 1 : de + 1;
                          [ids[de], ids[para]] = [ids[para], ids[de]];
                          return ids;
                        })
                      }
                    />
                  </li>
                ))}
                {outros.map((grupo) => (
                  <li key={grupo.id} className="px-3 py-1">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={false}
                        onChange={() => setGrupos((g) => [...g, grupo.id])}
                        className="size-4 accent-brasa"
                      />
                      <span className="text-fumaca">
                        {grupo.nome} <span className="text-sm">· {textoDaRegra(grupo)}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </fieldset>

        <fieldset className="space-y-1">
          <legend className="text-sm font-semibold text-creme">Situação</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} className="size-4 accent-brasa" />
            <span className="text-creme">Mostrar no cardápio</span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={esgotado} onChange={(e) => setEsgotado(e.target.checked)} className="size-4 accent-brasa" />
            <span className="text-creme">Esgotado <span className="text-sm text-fumaca">(aparece no cardápio, mas não pode ser pedido)</span></span>
          </label>
        </fieldset>

        {produto ? (
          <div className="border-t border-border pt-4">
            <ConfirmarExclusao
              titulo={`Excluir ${produto.nome}?`}
              rotuloDoGatilho={`Excluir o produto ${produto.nome}`}
              textoDoGatilho="Excluir produto"
              rotuloDoBotao="Excluir produto"
              classeDoGatilho="-ml-3"
              descricao={
                <p>
                  O produto sai do cardápio. Os pedidos já feitos continuam com o nome e o preço de{" "}
                  {formatarPreco(produto.preco_centavos)}. Isso não pode ser desfeito.
                </p>
              }
              onConfirmar={async () => {
                const problema = await tentar(cliente.from("produtos").delete().eq("id", produto.id));
                if (!problema) {
                  if (produto.foto_path && !produto.foto_path.startsWith("modelo/")) {
                    void cliente.storage.from("fotos").remove([produto.foto_path]);
                  }
                  anunciar(`${produto.nome} excluído.`);
                  onSalvo();
                  onFechar();
                }
                return problema;
              }}
            />
          </div>
        ) : null}
      </div>

      <footer className="flex flex-col-reverse gap-3 border-t border-border px-5 py-4 sm:flex-row sm:justify-end">
        <Dialog.Close asChild>
          <Button type="button" variant="outline">
            Cancelar
          </Button>
        </Dialog.Close>
        <Button type="submit" aria-disabled={salvando || reduzindo}>
          {salvando ? "Salvando…" : produto ? "Salvar produto" : "Criar produto"}
        </Button>
      </footer>
    </form>
  );
}
