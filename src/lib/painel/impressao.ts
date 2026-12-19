// Impressão do pedido em cupom de 80 mm ou em folha comum (PAIN-06).
import { formatarPreco } from "@/lib/dinheiro";
import { numeroDoPedido } from "@/lib/pedidos/mensagens";
import { dataEHoraNoFuso, STATUS_NO_PAINEL } from "./mensagens";
import type { LojaDoPainel, PedidoDoPainel } from "./tipos";

export type FormatoDeImpressao = "cupom" | "folha";

export function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const ESTILO: Record<FormatoDeImpressao, string> = {
  cupom: `
    @page { size: 80mm auto; margin: 3mm; }
    body { width: 72mm; font: 12px/1.35 "Courier New", monospace; }
    h1 { font-size: 20px; }
    .loja { font-size: 13px; }
  `,
  folha: `
    @page { size: A4; margin: 18mm; }
    body { max-width: 150mm; font: 14px/1.45 Arial, sans-serif; }
    h1 { font-size: 28px; }
    .loja { font-size: 16px; }
  `,
};

/** Página do pedido pronta para imprimir, só com texto e sem imagens. */
export function htmlDaImpressao(
  pedido: PedidoDoPainel,
  loja: Pick<LojaDoPainel, "nome" | "fuso_horario">,
  formato: FormatoDeImpressao,
  demonstracao: boolean,
): string {
  const itens = pedido.itens
    .map(
      (item) => `
      <tr>
        <td>
          <strong>${item.quantidade}× ${escapar(item.nome)}</strong>
          ${item.opcoes.map((o) => `<div class="detalhe">+ ${escapar(o)}</div>`).join("")}
          ${item.observacao ? `<div class="detalhe">Obs.: ${escapar(item.observacao)}</div>` : ""}
        </td>
        <td class="valor">${formatarPreco(item.total_centavos)}</td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Pedido ${numeroDoPedido(pedido.numero)} · ${escapar(pedido.mesa)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; color: #000; }
  h1 { margin: 0; }
  p { margin: 2px 0; }
  .loja { margin: 0 0 6px; font-weight: bold; text-transform: uppercase; }
  .linha { border-top: 1px dashed #000; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 0; vertical-align: top; }
  .valor { text-align: right; white-space: nowrap; padding-left: 8px; }
  .detalhe { font-size: 0.9em; }
  .total { display: flex; justify-content: space-between; font-weight: bold; font-size: 1.2em; }
  .aviso { font-size: 0.85em; text-align: center; }
  ${ESTILO[formato]}
</style>
</head>
<body>
  <p class="loja">${escapar(loja.nome)}</p>
  <h1>${escapar(pedido.mesa)} · ${numeroDoPedido(pedido.numero)}</h1>
  <p>${dataEHoraNoFuso(pedido.criado_em, loja.fuso_horario)}</p>
  ${pedido.cliente_nome ? `<p>Para: <strong>${escapar(pedido.cliente_nome)}</strong></p>` : ""}
  ${pedido.status === "cancelado" ? `<p><strong>${STATUS_NO_PAINEL.cancelado.toUpperCase()}</strong>${pedido.motivo_cancelamento ? `: ${escapar(pedido.motivo_cancelamento)}` : ""}</p>` : ""}
  <div class="linha"></div>
  <table>${itens}</table>
  ${pedido.observacao ? `<div class="linha"></div><p><strong>Observação:</strong> ${escapar(pedido.observacao)}</p>` : ""}
  <div class="linha"></div>
  <p class="total"><span>Total</span><span>${formatarPreco(pedido.total_centavos)}</span></p>
  ${demonstracao ? `<div class="linha"></div><p class="aviso">Projeto demonstrativo · loja fictícia</p>` : ""}
</body>
</html>`;
}

/** Imprime por um quadro escondido, sem abrir outra aba. */
export function imprimir(html: string) {
  const quadro = document.createElement("iframe");
  quadro.setAttribute("aria-hidden", "true");
  quadro.tabIndex = -1;
  quadro.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(quadro);
  const janela = quadro.contentWindow;
  if (!janela) {
    quadro.remove();
    return;
  }
  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  const remover = () => window.setTimeout(() => quadro.remove(), 500);
  janela.addEventListener("afterprint", remover, { once: true });
  window.setTimeout(() => {
    janela.focus();
    janela.print();
    // Alguns navegadores não disparam "afterprint" em quadros.
    window.setTimeout(remover, 60_000);
  }, 50);
}
