"use client";

import { useState, type FormEvent } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { textoDaRegra } from "@/lib/cardapio/adicionais";
import { formatarPreco, precoParaCampo } from "@/lib/dinheiro";
import { reordenar, tentar, type GrupoDoCadastro, type OpcaoDoCadastro } from "@/lib/painel/cadastro";
import { mover } from "@/lib/painel/ordem";
import { centavosDoTexto } from "@/lib/pedidos/mensagens";
import { cn } from "@/lib/utils";
import { BotoesDeOrdem, Chave, ConfirmarExclusao, estiloDoCampo } from "./campos";
import { usePainel } from "./provedor-painel";

type Recarregar = (focar?: string) => void;

/** Grupos de adicionais e opções (CARD-05 a CARD-09, PAIN-10). */
export function CadastroDeAdicionais({ grupos, recarregar }: { grupos: GrupoDoCadastro[]; recarregar: Recarregar }) {
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-pretty text-fumaca">
        Um grupo reúne escolhas como ponto da carne, tamanho ou molhos extras. O mesmo grupo pode ser usado em vários
        produtos: escolha os grupos de cada produto na aba “Produtos”.
      </p>
      <FormularioDeGrupo recarregar={recarregar} />
      {grupos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-fumaca">
          Nenhum grupo de adicionais ainda.
        </p>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {grupos.map((grupo) => (
            <li key={grupo.id}>
              <CartaoDoGrupo grupo={grupo} recarregar={recarregar} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type ValoresDoGrupo = { nome: string; minimo: string; maximo: string };

/** Problema nos valores do grupo (CARD-06), ou null. */
function problemaDoGrupo(v: ValoresDoGrupo): string | null {
  if (!v.nome.trim()) return "Escreva o nome do grupo.";
  const minimo = Number(v.minimo);
  const maximo = Number(v.maximo);
  if (!Number.isInteger(minimo) || !Number.isInteger(maximo) || v.minimo === "" || v.maximo === "") {
    return "Preencha o mínimo e o máximo com números inteiros.";
  }
  if (maximo < 1 || maximo > 20) return "O máximo precisa estar entre 1 e 20.";
  if (minimo < 0 || minimo > maximo) return "O mínimo precisa estar entre 0 e o máximo.";
  return null;
}

/** Criar um grupo novo ou editar um existente. */
function FormularioDeGrupo({
  grupo,
  recarregar,
  onFechar,
}: {
  grupo?: GrupoDoCadastro;
  recarregar: Recarregar;
  onFechar?: () => void;
}) {
  const { cliente, loja, anunciar } = usePainel();
  const [valores, setValores] = useState<ValoresDoGrupo>({
    nome: grupo?.nome ?? "",
    minimo: String(grupo?.minimo ?? 0),
    maximo: String(grupo?.maximo ?? 1),
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const prefixo = grupo ? `grupo-${grupo.id}` : "novo-grupo";

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const problema = problemaDoGrupo(valores);
    if (problema) return setErro(problema);
    if (salvando) return;
    setSalvando(true);
    const campos = { nome: valores.nome.trim(), minimo: Number(valores.minimo), maximo: Number(valores.maximo) };
    const falha = await tentar(
      grupo
        ? cliente.from("grupos_adicionais").update(campos).eq("id", grupo.id)
        : cliente.from("grupos_adicionais").insert({ ...campos, loja_id: loja.id }),
    );
    setSalvando(false);
    setErro(falha);
    if (falha) return;
    anunciar(grupo ? `Grupo ${campos.nome} salvo.` : `Grupo ${campos.nome} criado.`);
    if (!grupo) setValores({ nome: "", minimo: "0", maximo: "1" });
    onFechar?.();
    recarregar();
  }

  const campo = (chave: keyof ValoresDoGrupo, rotulo: string, extra: object, classe = "") => (
    <div className={classe}>
      <label htmlFor={`${prefixo}-${chave}`} className="block text-sm font-semibold text-creme">
        {rotulo}
      </label>
      <input
        id={`${prefixo}-${chave}`}
        value={valores[chave]}
        onChange={(e) => setValores((v) => ({ ...v, [chave]: e.target.value }))}
        autoComplete="off"
        className={cn(estiloDoCampo, "mt-1.5")}
        {...extra}
      />
    </div>
  );

  return (
    <form
      onSubmit={salvar}
      noValidate
      aria-label={grupo ? `Editar o grupo ${grupo.nome}` : "Novo grupo de adicionais"}
      className={cn("rounded-2xl border border-border p-4", grupo ? "mt-3 bg-carvao" : "bg-carvao-2")}
    >
      {grupo ? null : <h2 className="mb-3 font-semibold text-creme">Novo grupo de adicionais</h2>}
      <div className="flex flex-wrap items-end gap-3">
        {campo("nome", "Nome do grupo", { maxLength: 40, placeholder: grupo ? undefined : "Ex.: Ponto da carne…" }, "min-w-48 flex-1")}
        {campo("minimo", "Mínimo", { inputMode: "numeric", maxLength: 2 }, "w-24")}
        {campo("maximo", "Máximo", { inputMode: "numeric", maxLength: 2 }, "w-24")}
        <Button type="submit" aria-disabled={salvando}>
          {grupo ? null : <Plus aria-hidden />}
          {salvando ? "Salvando…" : grupo ? "Salvar" : "Criar grupo"}
        </Button>
        {onFechar ? (
          <Button type="button" variant="ghost" onClick={onFechar}>
            Cancelar
          </Button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-fumaca">
        Mínimo 0 deixa o grupo opcional; 1 ou mais torna a escolha obrigatória. Máximo 1 é escolha única.
      </p>
      <p role="alert" className="mt-1 text-sm font-medium text-destructive empty:hidden">
        {erro}
      </p>
    </form>
  );
}

function CartaoDoGrupo({ grupo, recarregar }: { grupo: GrupoDoCadastro; recarregar: Recarregar }) {
  const { cliente, anunciar } = usePainel();
  const [editando, setEditando] = useState(false);
  const disponiveis = grupo.opcoes.filter((o) => !o.esgotado).length;
  const idTitulo = `grupo-${grupo.id}`;

  return (
    <section aria-labelledby={idTitulo} className="h-full rounded-3xl border border-border bg-carvao-2/60 p-4 sm:p-5">
      <header className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="mr-auto min-w-0">
          <h2 id={idTitulo} className="titulo-letreiro text-3xl text-creme">
            {grupo.nome}
          </h2>
          <p className="text-sm text-fumaca">
            {textoDaRegra(grupo)}
            {grupo.minimo >= 1 ? " · obrigatório" : " · opcional"} ·{" "}
            {grupo.usos === 0 ? "não usado em produtos" : grupo.usos === 1 ? "usado em 1 produto" : `usado em ${grupo.usos} produtos`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {editando ? null : (
            <Button variant="ghost" size="sm" onClick={() => setEditando(true)} aria-label={`Editar o grupo ${grupo.nome}`}>
              Editar
            </Button>
          )}
          <ConfirmarExclusao
            titulo={`Excluir ${grupo.nome}?`}
            rotuloDoGatilho={`Excluir o grupo ${grupo.nome}`}
            rotuloDoBotao="Excluir grupo"
            descricao={
              <p>
                {grupo.usos > 0
                  ? `O grupo e as opções saem de ${grupo.usos === 1 ? "1 produto" : `${grupo.usos} produtos`}. `
                  : "O grupo e as opções serão excluídos. "}
                Pedidos já feitos não mudam. Isso não pode ser desfeito.
              </p>
            }
            onConfirmar={async () => {
              const problema = await tentar(cliente.from("grupos_adicionais").delete().eq("id", grupo.id));
              if (!problema) {
                anunciar(`Grupo ${grupo.nome} excluído.`);
                recarregar();
              }
              return problema;
            }}
          />
        </div>
      </header>

      {editando ? <FormularioDeGrupo grupo={grupo} recarregar={recarregar} onFechar={() => setEditando(false)} /> : null}

      {grupo.minimo > disponiveis ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-ambar/40 bg-[#241b10] px-3 py-2 text-sm text-creme">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-ambar" />
          A escolha é obrigatória, mas {disponiveis === 1 ? "só 1 opção está disponível" : `${disponiveis} opções estão disponíveis`}:
          os produtos com este grupo aparecem como esgotados.
        </p>
      ) : null}

      {grupo.opcoes.length > 0 ? (
        <ol className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-carvao-2">
          {grupo.opcoes.map((opcao, i) => (
            <LinhaDaOpcao
              key={opcao.id}
              opcao={opcao}
              lista={grupo.opcoes}
              primeira={i === 0}
              ultima={i === grupo.opcoes.length - 1}
              recarregar={recarregar}
            />
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-fumaca">Nenhuma opção ainda.</p>
      )}
      <NovaOpcao grupo={grupo} recarregar={recarregar} />
    </section>
  );
}

function LinhaDaOpcao({
  opcao,
  lista,
  primeira,
  ultima,
  recarregar,
}: {
  opcao: OpcaoDoCadastro;
  lista: OpcaoDoCadastro[];
  primeira: boolean;
  ultima: boolean;
  recarregar: Recarregar;
}) {
  const { cliente, avisar, anunciar } = usePainel();
  const [editando, setEditando] = useState(false);

  if (editando) {
    return (
      <li className="px-3 py-3">
        <FormularioDeOpcao
          opcao={opcao}
          grupoId={opcao.grupo_id}
          ordem={0}
          recarregar={recarregar}
          onFechar={() => setEditando(false)}
        />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
      <span className={cn("min-w-0 flex-1 basis-36", opcao.esgotado ? "text-fumaca" : "text-creme")}>
        {opcao.nome}
        <span className="block text-sm text-fumaca tabular-nums">
          {opcao.preco_centavos > 0 ? `+${formatarPreco(opcao.preco_centavos)}` : "sem custo"}
        </span>
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <Chave
          ligada={opcao.esgotado}
          onMudar={async (esgotado) => {
            const problema = await tentar(cliente.from("opcoes_adicionais").update({ esgotado }).eq("id", opcao.id));
            if (problema) avisar(problema, "erro");
            else anunciar(`${opcao.nome}: ${esgotado ? "esgotado" : "disponível"}.`);
            recarregar();
          }}
          rotulo={`Esgotado: ${opcao.nome}`}
          textoLigada="Esgotado"
          textoDesligada="Disponível"
        />
        <BotoesDeOrdem
          nome={`a opção ${opcao.nome}`}
          primeiro={primeira}
          ultimo={ultima}
          chave={`opcao-${opcao.id}`}
          onMover={async (direcao) => {
            const problema = await reordenar(cliente, "opcoes_adicionais", mover(lista, opcao.id, direcao));
            if (problema) avisar(problema, "erro");
            recarregar(`[data-mover="opcao-${opcao.id}-${direcao}"]`);
          }}
        />
        <Button variant="ghost" size="sm" onClick={() => setEditando(true)} aria-label={`Editar a opção ${opcao.nome}`}>
          Editar
        </Button>
        <ConfirmarExclusao
          titulo={`Excluir ${opcao.nome}?`}
          rotuloDoGatilho={`Excluir a opção ${opcao.nome}`}
          rotuloDoBotao="Excluir opção"
          descricao={<p>A opção sai do grupo. Pedidos já feitos não mudam.</p>}
          onConfirmar={async () => {
            const problema = await tentar(cliente.from("opcoes_adicionais").delete().eq("id", opcao.id));
            if (!problema) {
              anunciar(`Opção ${opcao.nome} excluída.`);
              recarregar();
            }
            return problema;
          }}
        />
      </div>
    </li>
  );
}

function NovaOpcao({ grupo, recarregar }: { grupo: GrupoDoCadastro; recarregar: Recarregar }) {
  const [aberta, setAberta] = useState(false);
  if (!aberta) {
    return (
      <Button variant="outline" size="sm" className="mt-4" onClick={() => setAberta(true)}>
        <Plus aria-hidden />
        Nova opção<span className="sr-only"> em {grupo.nome}</span>
      </Button>
    );
  }
  return (
    <div className="mt-4">
      <FormularioDeOpcao
        grupoId={grupo.id}
        ordem={grupo.opcoes.length}
        recarregar={recarregar}
        onFechar={() => setAberta(false)}
        continuar
      />
    </div>
  );
}

function FormularioDeOpcao({
  opcao,
  grupoId,
  ordem,
  recarregar,
  onFechar,
  continuar,
}: {
  opcao?: OpcaoDoCadastro;
  grupoId: string;
  ordem: number;
  recarregar: Recarregar;
  onFechar: () => void;
  /** Depois de adicionar, o formulário fica aberto para a próxima opção. */
  continuar?: boolean;
}) {
  const { cliente, loja, anunciar } = usePainel();
  const [nome, setNome] = useState(opcao?.nome ?? "");
  const [preco, setPreco] = useState(opcao ? precoParaCampo(opcao.preco_centavos) : "");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const prefixo = opcao ? `opcao-${opcao.id}` : `nova-opcao-${grupoId}`;

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const centavos = preco.trim() === "" ? 0 : centavosDoTexto(preco);
    if (!nome.trim()) return setErro("Escreva o nome da opção.");
    if (centavos === null || centavos > 99_999) return setErro("Escreva o preço extra, por exemplo 4,00 (até R$ 999,99).");
    if (salvando) return;
    setSalvando(true);
    const campos = { nome: nome.trim(), preco_centavos: centavos };
    const falha = await tentar(
      opcao
        ? cliente.from("opcoes_adicionais").update(campos).eq("id", opcao.id)
        : cliente.from("opcoes_adicionais").insert({ ...campos, loja_id: loja.id, grupo_id: grupoId, ordem }),
    );
    setSalvando(false);
    setErro(falha);
    if (falha) return;
    anunciar(opcao ? `Opção ${campos.nome} salva.` : `Opção ${campos.nome} adicionada.`);
    recarregar(continuar ? `#${prefixo}-nome` : undefined);
    if (continuar) {
      setNome("");
      setPreco("");
    } else onFechar();
  }

  return (
    <form onSubmit={salvar} noValidate aria-label={opcao ? `Editar a opção ${opcao.nome}` : "Nova opção"} className="flex flex-wrap items-end gap-2">
      <div className="min-w-40 flex-1">
        <label htmlFor={`${prefixo}-nome`} className="block text-sm font-semibold text-creme">
          Nome da opção
        </label>
        <input
          id={`${prefixo}-nome`}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={40}
          autoComplete="off"
          // Abre direto no campo: foi um clique em "Nova opção" ou "Editar".
          autoFocus
          className={cn(estiloDoCampo, "mt-1.5")}
        />
      </div>
      <div className="w-28">
        <label htmlFor={`${prefixo}-preco`} className="block text-sm font-semibold text-creme">
          Preço extra
        </label>
        <input
          id={`${prefixo}-preco`}
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          className={cn(estiloDoCampo, "mt-1.5")}
        />
      </div>
      <Button type="submit" aria-disabled={salvando}>
        {salvando ? "Salvando…" : opcao ? "Salvar" : "Adicionar"}
      </Button>
      <Button type="button" variant="ghost" onClick={onFechar}>
        {continuar ? "Fechar" : "Cancelar"}
      </Button>
      <p role="alert" className="w-full text-sm font-medium text-destructive empty:hidden">
        {erro}
      </p>
    </form>
  );
}
