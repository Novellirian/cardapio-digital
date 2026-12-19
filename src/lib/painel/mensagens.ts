// Regras e textos do painel da equipe, sem React, para poder testar
// (STAT-01 a STAT-04, STAT-08, CONTA-05, CONTA-08, CHAM-05, PAIN-02, PAIN-04, PAIN-05, PAIN-07).
import { listarNomes, numeroDoPedido, textoDoPagamento } from "@/lib/pedidos/mensagens";
import type { StatusPedido } from "@/lib/pedidos/tipos";
import type {
  ChamadoDoPainel,
  ContaAberta,
  DadosAtivos,
  MesaDoPainel,
  PedidoDoPainel,
  ResultadoFechamento,
  ResultadoStatus,
} from "./tipos";

/** Nome curto de cada status, como a equipe fala. */
export const STATUS_NO_PAINEL: Record<StatusPedido, string> = {
  recebido: "Recebido",
  em_preparo: "Em preparo",
  pronto: "Pronto",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export type StatusAtivo = "recebido" | "em_preparo" | "pronto";

/** Colunas do quadro de pedidos (PAIN-04). */
export const COLUNAS: { status: StatusAtivo; titulo: string; vazio: string }[] = [
  { status: "recebido", titulo: "Recebidos", vazio: "Nenhum pedido novo." },
  { status: "em_preparo", titulo: "Em preparo", vazio: "Nada em preparo." },
  { status: "pronto", titulo: "Prontos", vazio: "Nada esperando para servir." },
];

/** Próximo passo de cada status ativo (STAT-01): não existe voltar nem pular etapa. */
export const PROXIMO_PASSO: Record<StatusAtivo, { status: StatusPedido; acao: string }> = {
  recebido: { status: "em_preparo", acao: "Começar o preparo" },
  em_preparo: { status: "pronto", acao: "Marcar como pronto" },
  pronto: { status: "entregue", acao: "Marcar como entregue" },
};

export function estaAtivo(status: StatusPedido): status is StatusAtivo {
  return status === "recebido" || status === "em_preparo" || status === "pronto";
}

/** Motivos prontos para o cancelamento pela equipe; o cliente vê o motivo (STAT-04). */
export const MOTIVOS_DE_CANCELAMENTO = [
  "Item acabou",
  "Pedido repetido",
  "Pedido por engano ou mesa vazia",
  "Cliente desistiu",
] as const;

export const MOTIVO_MAXIMO = 140;

/** Pedido "Recebido" há mais de 5 minutos fica destacado (STAT-08). */
export const MINUTOS_PARA_ATRASO = 5;

export function estaAtrasado(pedido: Pick<PedidoDoPainel, "status" | "criado_em">, agora: number): boolean {
  return pedido.status === "recebido" && agora - Date.parse(pedido.criado_em) > MINUTOS_PARA_ATRASO * 60_000;
}

/** Conta aberta há mais de 3 horas fica destacada (CONTA-08). */
export const HORAS_PARA_CONTA_LONGA = 3;

export function contaEstaLonga(conta: Pick<ContaAberta, "aberta_em">, agora: number): boolean {
  return agora - Date.parse(conta.aberta_em) > HORAS_PARA_CONTA_LONGA * 3_600_000;
}

/** Pedidos que impedem o fechamento da conta (CONTA-05). */
export function pedidosQueImpedem(conta: Pick<ContaAberta, "pedidos">): number[] {
  return conta.pedidos
    .filter((p) => estaAtivo(p.status))
    .map((p) => p.numero)
    .sort((a, b) => a - b);
}

/** "o pedido #0041 está" ou "os pedidos #0041 e #0042 estão". */
function pedidosEmAndamento(numeros: number[]): string {
  const nomes = listarNomes(numeros.map(numeroDoPedido));
  return numeros.length === 1 ? `o pedido ${nomes} está` : `os pedidos ${nomes} estão`;
}

/** Por que a conta não pode ser fechada agora, ou null se pode (CONTA-05). */
export function motivoParaNaoFechar(conta: Pick<ContaAberta, "pedidos">): string | null {
  const numeros = pedidosQueImpedem(conta);
  if (numeros.length === 0) return null;
  return `Ainda não dá para fechar: ${pedidosEmAndamento(numeros)} em andamento. Marque como entregue ou cancele antes.`;
}

export type SituacaoDaMesa = "livre" | "ocupada" | "garcom" | "conta";

/** Situação da mesa na tela "Mesas" (PAIN-05). Pedir a conta vem antes de chamar o garçom. */
export function situacaoDaMesa(mesa: Pick<MesaDoPainel, "id" | "conta">, chamados: ChamadoDoPainel[]): SituacaoDaMesa {
  const daMesa = chamados.filter((c) => c.mesa_id === mesa.id);
  if (daMesa.some((c) => c.tipo === "conta")) return "conta";
  if (daMesa.some((c) => c.tipo === "garcom")) return "garcom";
  return mesa.conta ? "ocupada" : "livre";
}

export const NOME_DA_SITUACAO: Record<SituacaoDaMesa, string> = {
  livre: "Livre",
  ocupada: "Ocupada",
  garcom: "Chamou o garçom",
  conta: "Pediu a conta",
};

/** "Chamou o garçom" ou "Pediu a conta · Dinheiro, troco para R$ 100,00" (CHAM-02). */
export function textoDoChamado(chamado: Pick<ChamadoDoPainel, "tipo" | "forma_pagamento" | "troco_para_centavos">): string {
  if (chamado.tipo === "garcom" || !chamado.forma_pagamento) return "Chamou o garçom";
  return `Pediu a conta · ${textoDoPagamento(chamado.forma_pagamento, chamado.troco_para_centavos)}`;
}

/** Mensagem quando a mudança de status é recusada (STAT-02, STAT-04). */
export function mensagemDoStatus(resultado: Extract<ResultadoStatus, { ok: false }>): string {
  switch (resultado.erro) {
    case "ja_atualizado":
      return `Este pedido já estava como "${STATUS_NO_PAINEL[resultado.status]}". O quadro foi atualizado.`;
    case "transicao_invalida":
      return `Um pedido "${STATUS_NO_PAINEL[resultado.status]}" não pode mudar para esse status.`;
    case "motivo_obrigatorio":
      return `Escolha o motivo do cancelamento (até ${MOTIVO_MAXIMO} caracteres).`;
    case "pedido_nao_encontrado":
      return "Não encontramos este pedido.";
    case "falha":
      return "Não foi possível salvar agora. Confira a internet e tente de novo.";
  }
}

/** Mensagem quando o fechamento da conta é recusado (CONTA-05). */
export function mensagemDoFechamento(resultado: Extract<ResultadoFechamento, { ok: false }>): string {
  switch (resultado.erro) {
    case "pedidos_em_andamento":
      return `Ainda não dá para fechar: ${pedidosEmAndamento(resultado.numeros)} em andamento.`;
    case "ja_fechada":
      return "Esta conta já tinha sido fechada.";
    case "conta_nao_encontrada":
      return "Não encontramos esta conta.";
    case "falha":
      return "Não foi possível fechar agora. Confira a internet e tente de novo.";
  }
}

/** Pedidos e chamados que chegaram desde a última leitura, para o som e o anúncio (PAIN-02). */
export function novidades(anterior: DadosAtivos, atual: DadosAtivos) {
  const pedidosVistos = new Set(anterior.pedidos.map((p) => p.id));
  const chamadosVistos = new Set(anterior.chamados.map((c) => c.id));
  return {
    pedidos: atual.pedidos.filter((p) => p.status === "recebido" && !pedidosVistos.has(p.id)),
    chamados: atual.chamados.filter((c) => !chamadosVistos.has(c.id)),
  };
}

/** Frase para o leitor de tela: "Novo pedido #0042, Mesa 3. Mesa 5 pediu a conta." */
export function anuncioDasNovidades(novos: ReturnType<typeof novidades>): string {
  const frases = [
    ...novos.pedidos.map((p) => `Novo pedido ${numeroDoPedido(p.numero)}, ${p.mesa}.`),
    ...novos.chamados.map((c) => (c.tipo === "conta" ? `${c.mesa} pediu a conta.` : `${c.mesa} chamou o garçom.`)),
  ];
  return frases.join(" ");
}

/** Hora no fuso da loja: "19:42". */
export function horaNoFuso(iso: string, fuso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** Data e hora no fuso da loja: "18/12/2026, 19:42". */
export function dataEHoraNoFuso(iso: string, fuso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Dia de hoje no fuso da loja, no formato do campo de data: "2026-12-18". */
export function diaNoFuso(agora: Date, fuso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

/** Diferença entre o relógio do fuso e o UTC num instante, em milissegundos. */
function deslocamento(instante: number, fuso: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date(instante));
  const v = (tipo: Intl.DateTimeFormatPartTypes) => Number(partes.find((p) => p.type === tipo)?.value);
  return Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second")) - instante;
}

/** Meia-noite de um dia ("2026-12-18") no fuso da loja, como instante. */
function meiaNoite(dia: string, fuso: string): number {
  const [ano, mes, data] = dia.split("-").map(Number);
  const local = Date.UTC(ano, mes - 1, data);
  let instante = local - deslocamento(local, fuso);
  // Segunda passada: acerta dias de mudança de horário.
  instante = local - deslocamento(instante, fuso);
  return instante;
}

/** Início e fim (exclusivo) de um dia no fuso da loja, para filtrar o histórico (PAIN-07). */
export function intervaloDoDia(dia: string, fuso: string): { inicio: string; fim: string } {
  const [ano, mes, data] = dia.split("-").map(Number);
  const seguinte = new Date(Date.UTC(ano, mes - 1, data + 1)).toISOString().slice(0, 10);
  return {
    inicio: new Date(meiaNoite(dia, fuso)).toISOString(),
    fim: new Date(meiaNoite(seguinte, fuso)).toISOString(),
  };
}
