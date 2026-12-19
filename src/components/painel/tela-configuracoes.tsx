"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FormaPagamento } from "@/lib/cardapio/tipos";
import { carregarLojaDoCadastro, tentar, type LojaDoCadastro } from "@/lib/painel/cadastro";
import {
  DIA_INTEIRO,
  DIAS_DA_SEMANA,
  ehDiaInteiro,
  linhasDaSemana,
  problemaDosHorarios,
  semanaDasLinhas,
  type Intervalo,
  type Semana,
} from "@/lib/painel/horarios";
import { NOME_DA_FORMA } from "@/lib/pedidos/mensagens";
import { cn } from "@/lib/utils";
import { Campo, Chave, FalhaNoCadastro, ListaCarregando, TituloDaTela, estiloDoCampo } from "./campos";
import { usePainel, usePainelAberto } from "./provedor-painel";
import { useLeitura } from "./use-leitura";

const FORMAS: FormaPagamento[] = ["pix", "cartao", "dinheiro"];

/** Configurações da loja (PAIN-12): pausa, dados, formas de pagamento e horários. */
export function TelaConfiguracoes() {
  return usePainelAberto() ? <Configuracoes /> : <ListaCarregando linhas={4} />;
}

function Configuracoes() {
  const { dados, falhou, recarregar } = useLeitura(carregarLojaDoCadastro);

  return (
    <>
      <TituloDaTela titulo="Configurações" />
      {!dados ? (
        falhou ? (
          <FalhaNoCadastro onTentarDeNovo={() => recarregar()} />
        ) : (
          <ListaCarregando linhas={4} />
        )
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="space-y-5">
            <PausarPedidos pausados={dados.pedidos_pausados} recarregar={recarregar} />
            <DadosDaLoja loja={dados} recarregar={recarregar} />
          </div>
          <Horarios linhas={dados.horarios} recarregar={recarregar} />
        </div>
      )}
    </>
  );
}

function Secao({ titulo, id, children, className }: { titulo: string; id: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("rounded-3xl border border-border bg-carvao-2/60 p-4 sm:p-6", className)}>
      <h2 id={id} className="titulo-letreiro text-3xl text-creme">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/** HOR-05: vale na hora, mesmo dentro do horário. */
function PausarPedidos({ pausados, recarregar }: { pausados: boolean; recarregar: () => void }) {
  const { cliente, loja, atualizarLoja, avisar } = usePainel();
  const [salvando, setSalvando] = useState(false);

  async function mudar(pausar: boolean) {
    setSalvando(true);
    const problema = await tentar(cliente.from("lojas").update({ pedidos_pausados: pausar }).eq("id", loja.id));
    setSalvando(false);
    if (problema) avisar(problema, "erro");
    else {
      atualizarLoja({ pedidos_pausados: pausar });
      avisar(pausar ? "Pedidos pausados. Os clientes ainda podem chamar o garçom." : "Pedidos liberados de novo.");
    }
    recarregar();
  }

  return (
    <Secao titulo="Pausar pedidos" id="secao-pausa" className={cn(pausados && "border-ambar/50 bg-[#241b10]")}>
      <p className="mt-2 text-pretty text-fumaca">
        Para quando a cozinha está cheia ou um ingrediente acabou. Com os pedidos pausados, o cliente vê o cardápio, mas não
        consegue enviar pedidos; chamar o garçom e pedir a conta continuam funcionando.
      </p>
      <div className="mt-4">
        <Chave
          ligada={pausados}
          onMudar={(pausar) => void mudar(pausar)}
          rotulo="Pausar pedidos novos"
          textoLigada="Pedidos pausados"
          textoDesligada="Recebendo pedidos"
          desabilitada={salvando}
        />
      </div>
    </Secao>
  );
}

function DadosDaLoja({ loja: dados, recarregar }: { loja: LojaDoCadastro; recarregar: () => void }) {
  const { cliente, loja, atualizarLoja, avisar } = usePainel();
  const [nome, setNome] = useState(dados.nome);
  const [descricao, setDescricao] = useState(dados.descricao ?? "");
  const [formas, setFormas] = useState<FormaPagamento[]>(dados.formas_pagamento);
  const [erros, setErros] = useState<{ nome?: string; formas?: string; geral?: string }>({});
  const [salvando, setSalvando] = useState(false);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const limpo = nome.trim();
    const novos: typeof erros = {};
    if (limpo.length < 2) novos.nome = "O nome precisa ter pelo menos 2 letras.";
    if (formas.length === 0) novos.formas = "Marque pelo menos uma forma de pagamento.";
    setErros(novos);
    if (novos.nome || novos.formas) {
      document.getElementById(novos.nome ? "loja-nome" : "forma-pix")?.focus();
      return;
    }
    if (salvando) return;
    setSalvando(true);
    const ordenadas = FORMAS.filter((f) => formas.includes(f));
    const problema = await tentar(
      cliente
        .from("lojas")
        .update({ nome: limpo, descricao: descricao.trim() || null, formas_pagamento: ordenadas })
        .eq("id", loja.id),
    );
    setSalvando(false);
    if (problema) return setErros({ geral: problema });
    atualizarLoja({ nome: limpo });
    avisar("Dados da loja salvos.");
    recarregar();
  }

  return (
    <Secao titulo="Dados da loja" id="secao-dados">
      <form onSubmit={salvar} noValidate className="mt-4 space-y-4">
        <Campo
          id="loja-nome"
          rotulo="Nome da loja"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={60}
          autoComplete="organization"
          erro={erros.nome}
        />
        <div>
          <label htmlFor="loja-descricao" className="block text-sm font-semibold text-creme">
            Descrição <span className="font-normal text-fumaca">(opcional)</span>
          </label>
          <textarea
            id="loja-descricao"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={300}
            rows={3}
            aria-describedby="loja-descricao-dica"
            className={cn(estiloDoCampo, "mt-1.5 h-auto resize-y py-2.5")}
          />
          <p id="loja-descricao-dica" className="mt-1 text-xs text-fumaca">
            Aparece no alto do cardápio. {descricao.length}/300
          </p>
        </div>
        <fieldset aria-describedby={erros.formas ? "formas-erro" : "formas-dica"}>
          <legend className="text-sm font-semibold text-creme">Formas de pagamento aceitas</legend>
          <p id="formas-dica" className="mt-0.5 text-xs text-fumaca">
            O cliente escolhe uma ao enviar o pedido e paga na hora de fechar a conta.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {FORMAS.map((forma) => (
              <label
                key={forma}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border px-4 text-creme has-checked:border-brasa/60 has-checked:bg-brasa/12 has-focus-visible:outline-2 has-focus-visible:outline-ring"
              >
                <input
                  id={`forma-${forma}`}
                  type="checkbox"
                  checked={formas.includes(forma)}
                  onChange={(e) =>
                    setFormas((atuais) => (e.target.checked ? [...atuais, forma] : atuais.filter((f) => f !== forma)))
                  }
                  className="size-4 accent-brasa"
                />
                {NOME_DA_FORMA[forma]}
              </label>
            ))}
          </div>
          {erros.formas ? (
            <p id="formas-erro" className="mt-1 text-sm font-medium text-destructive">
              {erros.formas}
            </p>
          ) : null}
        </fieldset>
        <p role="alert" className="text-sm font-medium text-destructive empty:hidden">
          {erros.geral}
        </p>
        <Button type="submit" aria-disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar dados da loja"}
        </Button>
      </form>
    </Secao>
  );
}

const NOVO_INTERVALO: Intervalo = { abre: "18:00", fecha: "23:00" };

/** Editor de horários (HOR-01, HOR-02): vários intervalos por dia, dia inteiro ou fechado. */
function Horarios({ linhas, recarregar }: { linhas: LojaDoCadastro["horarios"]; recarregar: () => void }) {
  const { cliente, loja, avisar } = usePainel();
  const [semana, setSemana] = useState<Semana>(() => semanaDasLinhas(linhas));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const botaoSalvar = useRef<HTMLButtonElement>(null);
  const salva = JSON.stringify(semanaDasLinhas(linhas));
  const mudou = JSON.stringify(semana) !== salva;

  function mudarDia(dia: number, intervalos: Intervalo[]) {
    setSemana((atual) => atual.map((d, i) => (i === dia ? intervalos : d)));
    setErro(null);
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const problema = problemaDosHorarios(semana);
    if (problema) return setErro(problema);
    if (salvando) return;
    setSalvando(true);
    let falha: string | null = null;
    try {
      const { data, error } = await cliente.rpc("definir_horarios", {
        p_loja_id: loja.id,
        p_horarios: linhasDaSemana(semana),
      });
      const resultado = data as { ok?: boolean; erro?: string } | null;
      if (error || !resultado?.ok) {
        falha =
          resultado?.erro === "horario_sobreposto"
            ? "Há horários que se sobrepõem. Confira os dias com horário depois da meia-noite."
            : "Não foi possível salvar os horários. Confira os valores e tente de novo.";
      }
    } catch {
      falha = "Não foi possível salvar agora. Confira a internet e tente de novo.";
    }
    setSalvando(false);
    setErro(falha);
    if (!falha) {
      avisar("Horários salvos.");
      recarregar();
    }
  }

  return (
    <Secao titulo="Horários" id="secao-horarios">
      <p className="mt-2 text-pretty text-fumaca">
        Fora do horário o cardápio continua visível, mas não recebe pedidos. Um horário que passa da meia-noite (como 18h às
        2h) conta para o dia em que começa.
      </p>
      <form onSubmit={salvar} noValidate className="mt-4">
        <ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-carvao-2">
          {DIAS_DA_SEMANA.map(({ dia, nome }) => (
            <li key={dia}>
              <DiaDaSemana nome={nome} intervalos={semana[dia]} onMudar={(intervalos) => mudarDia(dia, intervalos)} />
            </li>
          ))}
        </ol>
        <p role="alert" className="mt-3 text-sm font-medium text-destructive empty:hidden">
          {erro}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button ref={botaoSalvar} type="submit" aria-disabled={salvando || !mudou}>
            {salvando ? "Salvando…" : "Salvar horários"}
          </Button>
          {mudou ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSemana(semanaDasLinhas(linhas));
                setErro(null);
                // O botão "Desfazer" some: o foco fica no "Salvar".
                botaoSalvar.current?.focus();
              }}
            >
              Desfazer mudanças
            </Button>
          ) : (
            <span className="text-sm text-fumaca">Sem mudanças para salvar.</span>
          )}
        </div>
      </form>
    </Secao>
  );
}

function DiaDaSemana({
  nome,
  intervalos,
  onMudar,
}: {
  nome: string;
  intervalos: Intervalo[];
  onMudar: (intervalos: Intervalo[]) => void;
}) {
  const diaInteiro = ehDiaInteiro(intervalos);
  const fechado = intervalos.length === 0;
  const prefixo = `horario-${nome.toLowerCase()}`;
  const botaoAdicionar = useRef<HTMLButtonElement>(null);

  return (
    <fieldset className="flex flex-wrap items-start gap-x-4 gap-y-2 px-3 py-3 sm:px-4">
      <legend className="float-left w-24 pt-2.5 font-semibold text-creme">{nome}</legend>
      <div className="min-w-0 flex-1 basis-56 space-y-2">
        {fechado ? (
          <p className="pt-2.5 text-fumaca">Fechado</p>
        ) : diaInteiro ? (
          <p className="pt-2.5 text-creme">Aberto o dia inteiro</p>
        ) : (
          intervalos.map((intervalo, i) => (
            <div key={i} className="grid max-w-sm grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-2">
              <label className="sr-only" htmlFor={`${prefixo}-${i}-abre`}>
                {nome}, horário {i + 1}: abre às
              </label>
              <input
                id={`${prefixo}-${i}-abre`}
                type="time"
                value={intervalo.abre}
                onChange={(e) => onMudar(intervalos.map((x, j) => (j === i ? { ...x, abre: e.target.value } : x)))}
                className={cn(estiloDoCampo, "px-2.5 [color-scheme:dark]")}
              />
              <span aria-hidden className="text-fumaca">
                às
              </span>
              <label className="sr-only" htmlFor={`${prefixo}-${i}-fecha`}>
                {nome}, horário {i + 1}: fecha às
              </label>
              <input
                id={`${prefixo}-${i}-fecha`}
                type="time"
                value={intervalo.fecha}
                onChange={(e) => onMudar(intervalos.map((x, j) => (j === i ? { ...x, fecha: e.target.value } : x)))}
                className={cn(estiloDoCampo, "px-2.5 [color-scheme:dark]")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  onMudar(intervalos.filter((_, j) => j !== i));
                  // O botão clicado some com o horário: o foco vai para "Horário".
                  window.setTimeout(() => botaoAdicionar.current?.focus(), 0);
                }}
                title="Tirar este horário"
              >
                <X aria-hidden />
                <span className="sr-only">
                  Tirar o horário {i + 1} de {nome}
                </span>
              </Button>
            </div>
          ))
        )}
        <div className="flex flex-wrap gap-1">
          {diaInteiro ? null : (
            <Button
              ref={botaoAdicionar}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onMudar([...intervalos, NOVO_INTERVALO])}
            >
              <Plus aria-hidden />
              Horário<span className="sr-only"> em {nome}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={diaInteiro}
            className="aria-pressed:bg-creme/10"
            onClick={() => onMudar(diaInteiro ? [] : [DIA_INTEIRO])}
          >
            Dia inteiro<span className="sr-only"> em {nome}</span>
          </Button>
          <Button type="button" variant="ghost" size="sm" aria-pressed={fechado} className="aria-pressed:bg-creme/10" onClick={() => onMudar([])}>
            Fechado<span className="sr-only"> em {nome}</span>
          </Button>
        </div>
      </div>
    </fieldset>
  );
}
