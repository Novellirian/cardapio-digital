// Textos do pedido, dos pedidos da mesa e dos chamados, mostrados ao cliente.
// Sem dependência de React, para poder testar (PED-03, STAT-05, STAT-07, CHAM-02, CHAM-04).
import type { FormaPagamento } from "@/lib/cardapio/tipos";
import { formatarPreco } from "@/lib/dinheiro";
import { textoProximaAbertura } from "@/lib/horario";
import type { PedidoDaMesa, ResultadoChamado, ResultadoEnvio, StatusPedido } from "./tipos";

/** Número do pedido com quatro dígitos: 42 → "#0042" (PED-09). */
export function numeroDoPedido(numero: number): string {
  return `#${String(numero).padStart(4, "0")}`;
}

/** Textos de cada status para o cliente (STAT-07). */
export const TEXTO_DO_STATUS: Record<StatusPedido, string> = {
  recebido: "Enviado. Aguardando a cozinha confirmar",
  em_preparo: "Em preparo",
  pronto: "Pronto! Já vai para a sua mesa",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

/** Etapas do pedido na ordem (STAT-01). */
export const ETAPAS: { status: Exclude<StatusPedido, "cancelado">; nome: string }[] = [
  { status: "recebido", nome: "Enviado" },
  { status: "em_preparo", nome: "Em preparo" },
  { status: "pronto", nome: "Pronto" },
  { status: "entregue", nome: "Entregue" },
];

export const NOME_DA_FORMA: Record<FormaPagamento, string> = {
  cartao: "Cartão",
  pix: "Pix",
  dinheiro: "Dinheiro",
};

const listaPtBr = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" });

/** "A", "A e B", "A, B e C", sem repetir nomes. */
export function listarNomes(nomes: string[]): string {
  return listaPtBr.format([...new Set(nomes)]);
}

/** "agora mesmo", "há 1 min", "há 1 h", "há 1 h 5 min". */
export function textoHaQuanto(milissegundos: number): string {
  const minutos = Math.floor(Math.max(0, milissegundos) / 60_000);
  if (minutos < 1) return "agora mesmo";
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `há ${horas} h` : `há ${horas} h ${resto} min`;
}

/**
 * Mensagem de recusa do envio (PED-03, PED-11, HOR-04, HOR-05, MESA-04).
 * `nomesDasLinhas` são os nomes dos produtos na ordem do carrinho enviado.
 */
export function mensagemDoEnvio(
  resultado: Extract<ResultadoEnvio, { ok: false }>,
  nomesDasLinhas: string[],
  agora: Date,
): string {
  const guardado = "Seu carrinho continua guardado.";
  switch (resultado.erro) {
    case "loja_fechada": {
      const { proxima_abertura, fuso_horario } = resultado.situacao;
      return proxima_abertura
        ? `A loja está fechada. ${textoProximaAbertura(proxima_abertura, agora, fuso_horario)}. ${guardado}`
        : `A loja está fechada no momento. ${guardado}`;
    }
    case "loja_pausada":
      return `A cozinha não está recebendo pedidos agora. Se precisar, chame o garçom. ${guardado}`;
    case "itens_indisponiveis": {
      const nomes = [...new Set(resultado.indices.map((i) => nomesDasLinhas[i]).filter(Boolean))];
      return nomes.length > 1
        ? `${listarNomes(nomes)} acabaram ou saíram do cardápio. Remova esses itens para enviar o pedido.`
        : `${nomes[0] ?? "Um item"} acabou ou saiu do cardápio. Remova o item para enviar o pedido.`;
    }
    case "escolhas_invalidas": {
      const nomes = [...new Set(resultado.indices.map((i) => nomesDasLinhas[i]).filter(Boolean))];
      return nomes.length > 1
        ? `O cardápio mudou e ${listarNomes(nomes)} precisam ser montados de novo. Remova e adicione outra vez.`
        : `O cardápio mudou e ${nomes[0] ?? "um item"} precisa ser montado de novo. Remova e adicione outra vez.`;
    }
    case "preco_mudou":
      return `Os preços mudaram desde que você montou o carrinho. O novo total é ${formatarPreco(resultado.total_centavos)}. Confira e envie de novo.`;
    case "mesa_inativa":
      return "Este QR code não está mais ativo. Peça ajuda à equipe.";
    case "loja_expirada":
      return "Esta loja de teste expirou.";
    case "limite_demonstracao":
      return "A demonstração atingiu o limite de pedidos de hoje.";
    case "carrinho_vazio":
      return "Seu carrinho está vazio.";
    case "carrinho_grande":
      return "O carrinho passou do limite de 30 itens diferentes. Remova alguns para enviar.";
    case "pedido_invalido":
      return "Não foi possível enviar o pedido. Confira o carrinho e tente de novo.";
    case "falha":
      return "Não foi possível enviar agora. Confira sua internet e tente de novo.";
  }
}

/** Mensagem de recusa do cancelamento (STAT-05). */
export function mensagemDoCancelamento(erro: "pedido_nao_encontrado" | "ja_aceito" | "falha"): string {
  switch (erro) {
    case "ja_aceito":
      return "Não foi possível cancelar: a cozinha já começou a preparar.";
    case "pedido_nao_encontrado":
      return "Não encontramos este pedido. Peça ajuda à equipe.";
    case "falha":
      return "Não foi possível cancelar agora. Confira sua internet e tente de novo.";
  }
}

/** Mensagem de recusa do chamado (CHAM-02, CHAM-03). */
export function mensagemDoChamado(resultado: Extract<ResultadoChamado, { ok: false }>): string {
  switch (resultado.erro) {
    case "sem_conta":
      return "Você pode pedir a conta depois do primeiro pedido.";
    case "forma_invalida":
      return "Escolha uma das formas de pagamento da lista.";
    case "troco_invalido":
      return `O troco precisa ser para um valor maior que o total da conta (${formatarPreco(resultado.total_centavos)}).`;
    case "mesa_inativa":
      return "Este QR code não está mais ativo. Peça ajuda à equipe.";
    case "loja_expirada":
      return "Esta loja de teste expirou.";
    case "pedido_invalido":
    case "falha":
      return "Não foi possível chamar agora. Confira sua internet e tente de novo.";
  }
}

/** "Pix", "Cartão", "Dinheiro, troco para R$ 100,00" (CHAM-02). */
export function textoDoPagamento(forma: FormaPagamento, trocoPara: number | null): string {
  return forma === "dinheiro" && trocoPara
    ? `Dinheiro, troco para ${formatarPreco(trocoPara)}`
    : NOME_DA_FORMA[forma];
}

/**
 * Valor digitado em reais para centavos: "50" → 5000, "50,5" → 5050, "R$ 1.234,56" → 123456.
 * Devolve null se o texto não for um valor válido.
 */
export function centavosDoTexto(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(limpo) || /^\d+(,\d{1,2})?$/.test(limpo)) {
    const [reais, centavos = ""] = limpo.replace(/\./g, "").split(",");
    return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
  }
  if (/^\d+\.\d{1,2}$/.test(limpo)) {
    const [reais, centavos] = limpo.split(".");
    return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
  }
  return null;
}

/**
 * A conta foi fechada (CONTA-06) quando os pedidos que este celular enviou
 * não aparecem mais entre os pedidos da conta aberta da mesa.
 */
export function contaFoiFechada(meusNumeros: number[], pedidos: Pick<PedidoDaMesa, "numero">[]): boolean {
  if (meusNumeros.length === 0) return false;
  const naConta = new Set(pedidos.map((p) => p.numero));
  return meusNumeros.every((numero) => !naConta.has(numero));
}

/** Texto do status, com o motivo quando a equipe cancelou (STAT-04, STAT-07). */
export function textoDoStatusDoPedido(pedido: Pick<PedidoDaMesa, "status" | "cancelado_por" | "motivo_cancelamento">): string {
  if (pedido.status !== "cancelado") return TEXTO_DO_STATUS[pedido.status];
  if (pedido.cancelado_por === "cliente") return "Cancelado por quem fez o pedido";
  return pedido.motivo_cancelamento ? `Cancelado: ${pedido.motivo_cancelamento}` : "Cancelado";
}

/**
 * Anúncio das mudanças de status entre duas consultas, para leitor de tela (STAT-07).
 * Pedidos novos de outras pessoas da mesa não são anunciados.
 */
export function anuncioDeMudancas(antes: PedidoDaMesa[], depois: PedidoDaMesa[]): string {
  const anterior = new Map(antes.map((p) => [p.numero, p.status]));
  return depois
    .filter((p) => anterior.has(p.numero) && anterior.get(p.numero) !== p.status)
    .map((p) => `Pedido ${numeroDoPedido(p.numero)}: ${textoDoStatusDoPedido(p)}.`)
    .join(" ");
}
