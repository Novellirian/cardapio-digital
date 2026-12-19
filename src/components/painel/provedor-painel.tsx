"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { carregarAtivos, carregarLoja } from "@/lib/painel/consultas";
import { anuncioDasNovidades, estaAtivo, novidades } from "@/lib/painel/mensagens";
import { ativarSom, desativarSom, somDeChamado, somDePedido } from "@/lib/painel/som";
import type { DadosAtivos, LojaDoPainel } from "@/lib/painel/tipos";
import { numeroDoPedido } from "@/lib/pedidos/mensagens";
import type { StatusPedido } from "@/lib/pedidos/tipos";
import { clienteDoNavegador } from "@/lib/supabase/navegador";
import type { Database } from "@/lib/supabase/tipos-banco";
import { CabecalhoPainel } from "./cabecalho-painel";
import { Avisos, type Aviso } from "./avisos";
import { CabecalhoCarregando, LojaDeTesteVencida, PainelSemAcesso, PainelComFalha } from "./estados-painel";

export type Conexao = "conectando" | "conectado" | "sem_conexao";

type ContextoPainel = {
  cliente: SupabaseClient<Database>;
  loja: LojaDoPainel;
  /** null até a primeira leitura terminar. */
  dados: DadosAtivos | null;
  falhou: boolean;
  conexao: Conexao;
  recarregar: () => Promise<void>;
  /** Mostra a mudança na hora, antes da próxima leitura confirmar. */
  aplicarStatus: (pedidoId: string, status: StatusPedido) => void;
  somAtivo: boolean;
  alternarSom: () => void;
  /** Texto só para leitor de tela. */
  anunciar: (texto: string) => void;
  /** Aviso visível no rodapé (também lido pelo leitor de tela). */
  avisar: (texto: string, tipo?: Aviso["tipo"]) => void;
  sair: () => void;
  /** Visitante da demonstração (login anônimo), numa loja de teste só dele. */
  visitante: boolean;
  /** Depois de salvar nas configurações: nome e pausa aparecem no cabeçalho na hora. */
  atualizarLoja: (mudancas: Partial<Pick<LojaDoPainel, "nome" | "pedidos_pausados">>) => void;
};

function lojaVenceu(loja: LojaDoPainel): boolean {
  return loja.expira_em !== null && new Date(loja.expira_em).getTime() <= Date.now();
}

const Contexto = createContext<ContextoPainel | null>(null);

export function usePainel(): ContextoPainel {
  const valor = use(Contexto);
  if (!valor) throw new Error("usePainel só funciona depois que o painel abriu (ver usePainelAberto).");
  return valor;
}

/** null enquanto a sessão é conferida (inclusive na renderização do servidor). */
export function usePainelAberto(): ContextoPainel | null {
  return use(Contexto);
}

/** Contorno comum: cabeçalho e conteúdo. As páginas sempre são renderizadas, mesmo antes da sessão. */
function Moldura({ cabecalho, children }: { cabecalho: ReactNode; children: ReactNode }) {
  return (
    <>
      {cabecalho}
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[100rem] px-4 pt-5 pb-28 outline-none sm:px-6 lg:px-8">
        {children}
      </main>
    </>
  );
}

type Sessao =
  | { estado: "verificando" }
  | { estado: "sem_acesso" }
  | { estado: "falha" }
  | { estado: "expirada" }
  | { estado: "pronto"; loja: LojaDoPainel; visitante: boolean };

/**
 * Porta de entrada do painel (DT-22): confere a sessão da equipe no navegador, descobre a loja
 * e mantém os pedidos, chamados e mesas atualizados em tempo real (PAIN-02, PAIN-03).
 * Sem sessão, leva para /entrar. Os dados em si são protegidos pelo RLS (DT-04).
 */
export function ProvedorPainel({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [sessao, setSessao] = useState<Sessao>({ estado: "verificando" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const cliente = clienteDoNavegador();
    let ativo = true;

    cliente.auth
      .getSession()
      .then(async ({ data }) => {
        if (!data.session) {
          router.replace("/entrar");
          return;
        }
        const visitante = data.session.user.is_anonymous === true;
        const loja = await carregarLoja(cliente);
        if (!ativo) return;
        // DEMO-05: loja de teste vencida, ou já apagada pela limpeza (o visitante fica sem loja).
        if (loja ? lojaVenceu(loja) : visitante) setSessao({ estado: "expirada" });
        else setSessao(loja ? { estado: "pronto", loja, visitante } : { estado: "sem_acesso" });
      })
      .catch(() => {
        if (ativo) setSessao({ estado: "falha" });
      });

    const { data } = cliente.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT") router.replace("/entrar");
    });

    return () => {
      ativo = false;
      data.subscription.unsubscribe();
    };
  }, [router, tentativa]);

  const sair = useCallback(() => {
    void clienteDoNavegador()
      .auth.signOut()
      .finally(() => router.replace("/entrar"));
  }, [router]);

  if (sessao.estado === "verificando") return <Moldura cabecalho={<CabecalhoCarregando />}>{children}</Moldura>;
  if (sessao.estado === "sem_acesso") return <PainelSemAcesso onSair={sair} />;
  if (sessao.estado === "expirada") {
    return (
      <LojaDeTesteVencida
        onCriada={() => {
          setSessao({ estado: "verificando" });
          setTentativa((t) => t + 1);
        }}
      />
    );
  }
  if (sessao.estado === "falha") {
    return (
      <PainelComFalha
        onTentarDeNovo={() => {
          setSessao({ estado: "verificando" });
          setTentativa((t) => t + 1);
        }}
      />
    );
  }
  return (
    <PainelAtivo
      loja={sessao.loja}
      visitante={sessao.visitante}
      sair={sair}
      atualizarLoja={(mudancas) =>
        setSessao((atual) => (atual.estado === "pronto" ? { ...atual, loja: { ...atual.loja, ...mudancas } } : atual))
      }
    >
      {children}
    </PainelAtivo>
  );
}

const VAZIO: DadosAtivos = { pedidos: [], chamados: [], mesas: [] };

function PainelAtivo({
  loja,
  visitante,
  sair,
  atualizarLoja,
  children,
}: {
  loja: LojaDoPainel;
  visitante: boolean;
  sair: () => void;
  atualizarLoja: ContextoPainel["atualizarLoja"];
  children: ReactNode;
}) {
  const [cliente] = useState(clienteDoNavegador);
  const [dados, setDados] = useState<DadosAtivos | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [conexao, setConexao] = useState<Conexao>("conectando");
  const [somAtivo, setSomAtivo] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const ultimos = useRef<DadosAtivos | null>(null);
  const somLigado = useRef(false);
  const sequencia = useRef(0);

  const anunciar = useCallback((texto: string) => {
    // Limpa antes de escrever, para o leitor de tela repetir frases iguais.
    setAnuncio("");
    window.setTimeout(() => setAnuncio(texto), 60);
  }, []);

  const avisar = useCallback((texto: string, tipo: Aviso["tipo"] = "ok") => {
    setAviso({ texto, tipo, id: Date.now() });
  }, []);

  const recarregar = useCallback(async () => {
    const minha = ++sequencia.current;
    try {
      const novos = await carregarAtivos(cliente, loja.id);
      // Uma leitura mais nova já chegou: esta ficou velha.
      if (minha !== sequencia.current) return;
      const anteriores = ultimos.current;
      ultimos.current = novos;
      setDados(novos);
      setFalhou(false);
      if (anteriores) {
        const chegaram = novidades(anteriores, novos);
        if (chegaram.pedidos.length > 0 || chegaram.chamados.length > 0) {
          anunciar(anuncioDasNovidades(chegaram));
          if (somLigado.current) {
            if (chegaram.pedidos.length > 0) somDePedido();
            else somDeChamado();
          }
        }
      }
    } catch {
      if (minha === sequencia.current) setFalhou(true);
    }
  }, [anunciar, cliente, loja.id]);

  const aplicarStatus = useCallback((pedidoId: string, status: StatusPedido) => {
    const atual = ultimos.current;
    const numero = atual?.pedidos.find((p) => p.id === pedidoId)?.numero;
    if (!atual || numero === undefined) return;
    const proximo: DadosAtivos = {
      ...atual,
      pedidos: atual.pedidos.map((p) => (p.id === pedidoId ? { ...p, status } : p)).filter((p) => estaAtivo(p.status)),
      mesas: atual.mesas.map((m) => {
        if (!m.conta?.pedidos.some((p) => p.numero === numero)) return m;
        const pedidos = m.conta.pedidos.map((p) => (p.numero === numero ? { ...p, status } : p));
        const total_centavos = pedidos.filter((p) => p.status !== "cancelado").reduce((s, p) => s + p.total_centavos, 0);
        return { ...m, conta: { ...m.conta, pedidos, total_centavos } };
      }),
    };
    ultimos.current = proximo;
    setDados(proximo);
  }, []);

  // Tempo real (PAIN-02) e reconexão (PAIN-03): qualquer mudança na loja dispara uma nova leitura.
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    const agendar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => void recarregar(), 250);
    };
    const filtro = `loja_id=eq.${loja.id}`;

    const canal = cliente
      .channel(`painel-${loja.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos", filter: filtro }, (mudanca) => {
        const novo = mudanca.new as { numero?: number; status?: string; cancelado_por?: string; comanda_id?: string };
        if (mudanca.eventType === "UPDATE" && novo.status === "cancelado" && novo.cancelado_por === "cliente") {
          const mesa = ultimos.current?.pedidos.find((p) => p.numero === novo.numero)?.mesa;
          avisar(
            `O cliente cancelou o pedido ${numeroDoPedido(novo.numero ?? 0)}${mesa ? ` (${mesa})` : ""}.`,
            "atencao",
          );
        }
        agendar();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "chamados", filter: filtro }, agendar)
      .on("postgres_changes", { event: "*", schema: "public", table: "comandas", filter: filtro }, agendar)
      .subscribe((estado) => {
        if (estado === "SUBSCRIBED") {
          setConexao("conectado");
          // Primeira leitura e, depois de uma queda, recarrega tudo para não perder nada.
          void recarregar();
        } else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT") {
          setConexao("sem_conexao");
        }
      });

    const caiu = () => setConexao("sem_conexao");
    const voltou = () => {
      void recarregar();
      // Se a conexão em tempo real não chegou a cair, não haverá nova inscrição para avisar.
      if (canal.state === "joined") setConexao("conectado");
    };
    const aoVoltarParaAba = () => {
      if (document.visibilityState === "visible") void recarregar();
    };
    window.addEventListener("offline", caiu);
    window.addEventListener("online", voltou);
    document.addEventListener("visibilitychange", aoVoltarParaAba);

    return () => {
      clearTimeout(espera);
      window.removeEventListener("offline", caiu);
      window.removeEventListener("online", voltou);
      document.removeEventListener("visibilitychange", aoVoltarParaAba);
      void cliente.removeChannel(canal);
    };
  }, [avisar, cliente, loja.id, recarregar]);

  const alternarSom = useCallback(() => {
    if (somLigado.current) {
      somLigado.current = false;
      setSomAtivo(false);
      desativarSom();
      anunciar("Som de novos pedidos desligado.");
      return;
    }
    void ativarSom().then((ligou) => {
      somLigado.current = ligou;
      setSomAtivo(ligou);
      if (ligou) anunciar("Som de novos pedidos ativado.");
      else avisar("Este navegador não permitiu tocar som.", "erro");
    });
  }, [anunciar, avisar]);

  const valor: ContextoPainel = {
    cliente,
    loja,
    dados,
    falhou,
    conexao,
    recarregar,
    aplicarStatus,
    somAtivo,
    alternarSom,
    anunciar,
    avisar,
    sair,
    visitante,
    atualizarLoja,
  };

  return (
    <Contexto value={valor}>
      <Moldura cabecalho={<CabecalhoPainel dados={dados ?? VAZIO} />}>{children}</Moldura>
      <p role="status" aria-live="polite" className="sr-only">
        {anuncio}
      </p>
      <Avisos aviso={aviso} onFechar={() => setAviso(null)} />
    </Contexto>
  );
}
