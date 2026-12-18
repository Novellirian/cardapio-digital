import { describe, expect, it } from "vitest";
import type { Situacao } from "@/lib/cardapio/tipos";
import {
  anuncioDeMudancas,
  centavosDoTexto,
  contaFoiFechada,
  listarNomes,
  mensagemDoCancelamento,
  mensagemDoChamado,
  mensagemDoEnvio,
  numeroDoPedido,
  textoDoPagamento,
  textoDoStatusDoPedido,
  textoHaQuanto,
  TEXTO_DO_STATUS,
} from "./mensagens";
import type { PedidoDaMesa } from "./tipos";

// Quarta-feira, 16/12/2026, 15h em São Paulo.
const agora = new Date("2026-12-16T18:00:00Z");
const fechada: Situacao = {
  aberta: false,
  pausada: false,
  aceita_pedidos: false,
  proxima_abertura: "2026-12-16T21:00:00Z",
  fuso_horario: "America/Sao_Paulo",
};

function pedido(numero: number, status: PedidoDaMesa["status"], extra: Partial<PedidoDaMesa> = {}): PedidoDaMesa {
  return {
    numero,
    status,
    cliente_nome: null,
    observacao: null,
    total_centavos: 1000,
    criado_em: "2026-12-16T17:50:00Z",
    cancelado_por: null,
    motivo_cancelamento: null,
    itens: [],
    ...extra,
  };
}

describe("numeroDoPedido", () => {
  it("PED-09: mostra o número com quatro dígitos", () => {
    expect(numeroDoPedido(42)).toBe("#0042");
    expect(numeroDoPedido(12345)).toBe("#12345");
  });
});

describe("textos de status", () => {
  it("STAT-07: usa os textos combinados para o cliente", () => {
    expect(TEXTO_DO_STATUS.recebido).toBe("Enviado. Aguardando a cozinha confirmar");
    expect(TEXTO_DO_STATUS.pronto).toBe("Pronto! Já vai para a sua mesa");
  });

  it("STAT-04: pedido cancelado pela equipe mostra o motivo", () => {
    const cancelado = pedido(1, "cancelado", { cancelado_por: "equipe", motivo_cancelamento: "Item acabou" });
    expect(textoDoStatusDoPedido(cancelado)).toBe("Cancelado: Item acabou");
  });

  it("STAT-05: pedido cancelado pelo cliente diz quem cancelou", () => {
    expect(textoDoStatusDoPedido(pedido(1, "cancelado", { cancelado_por: "cliente" }))).toBe(
      "Cancelado por quem fez o pedido",
    );
  });

  it("anuncia só as mudanças de status de pedidos que já estavam na tela", () => {
    const antes = [pedido(1, "recebido"), pedido(2, "recebido")];
    const depois = [pedido(3, "recebido"), pedido(2, "em_preparo"), pedido(1, "recebido")];
    expect(anuncioDeMudancas(antes, depois)).toBe("Pedido #0002: Em preparo.");
    expect(anuncioDeMudancas(depois, depois)).toBe("");
  });
});

describe("textoHaQuanto", () => {
  it("CHAM-04: mostra há quanto tempo, em minutos e horas", () => {
    expect(textoHaQuanto(20_000)).toBe("agora mesmo");
    expect(textoHaQuanto(2 * 60_000 + 5_000)).toBe("há 2 min");
    expect(textoHaQuanto(60 * 60_000)).toBe("há 1 h");
    expect(textoHaQuanto(65 * 60_000)).toBe("há 1 h 5 min");
    expect(textoHaQuanto(-5_000)).toBe("agora mesmo");
  });
});

describe("mensagemDoEnvio", () => {
  const nomes = ["Fumaça Bacon", "Milkshake", "Fumaça Bacon"];

  it("PED-03: loja fechada mostra quando abre e que o carrinho foi guardado", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "loja_fechada", situacao: fechada }, nomes, agora)).toBe(
      "A loja está fechada. Abre hoje às 18h. Seu carrinho continua guardado.",
    );
    expect(
      mensagemDoEnvio({ ok: false, erro: "loja_fechada", situacao: { ...fechada, proxima_abertura: null } }, nomes, agora),
    ).toBe("A loja está fechada no momento. Seu carrinho continua guardado.");
  });

  it("PED-03: pedidos pausados repetem o aviso de HOR-05", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "loja_pausada", situacao: fechada }, nomes, agora)).toBe(
      "A cozinha não está recebendo pedidos agora. Se precisar, chame o garçom. Seu carrinho continua guardado.",
    );
  });

  it("PED-03: lista os itens indisponíveis, sem repetir nomes", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "itens_indisponiveis", indices: [1] }, nomes, agora)).toBe(
      "Milkshake acabou ou saiu do cardápio. Remova o item para enviar o pedido.",
    );
    expect(mensagemDoEnvio({ ok: false, erro: "itens_indisponiveis", indices: [0, 1, 2] }, nomes, agora)).toBe(
      "Fumaça Bacon e Milkshake acabaram ou saíram do cardápio. Remova esses itens para enviar o pedido.",
    );
  });

  it("PED-03: escolhas que não valem mais pedem para montar o item de novo", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "escolhas_invalidas", indices: [0] }, nomes, agora)).toBe(
      "O cardápio mudou e Fumaça Bacon precisa ser montado de novo. Remova e adicione outra vez.",
    );
  });

  it("PED-03: preço mudado mostra o novo total", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "preco_mudou", total_centavos: 4590, precos: [] }, nomes, agora)).toBe(
      "Os preços mudaram desde que você montou o carrinho. O novo total é R$\u00a045,90. Confira e envie de novo.",
    );
  });

  it("PED-11 e MESA-04: limite da demonstração e QR inativo", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "limite_demonstracao" }, nomes, agora)).toBe(
      "A demonstração atingiu o limite de pedidos de hoje.",
    );
    expect(mensagemDoEnvio({ ok: false, erro: "mesa_inativa" }, nomes, agora)).toBe(
      "Este QR code não está mais ativo. Peça ajuda à equipe.",
    );
  });

  it("PED-07: falha de rede pede para tentar de novo", () => {
    expect(mensagemDoEnvio({ ok: false, erro: "falha" }, nomes, agora)).toBe(
      "Não foi possível enviar agora. Confira sua internet e tente de novo.",
    );
  });
});

describe("cancelamento e chamados", () => {
  it("STAT-05: pedido já aceito não pode ser cancelado", () => {
    expect(mensagemDoCancelamento("ja_aceito")).toBe("Não foi possível cancelar: a cozinha já começou a preparar.");
  });

  it("CHAM-02: troco precisa ser maior que o total", () => {
    expect(mensagemDoChamado({ ok: false, erro: "troco_invalido", total_centavos: 7800 })).toBe(
      "O troco precisa ser para um valor maior que o total da conta (R$\u00a078,00).",
    );
  });

  it("CHAM-03: pedir a conta só depois do primeiro pedido", () => {
    expect(mensagemDoChamado({ ok: false, erro: "sem_conta" })).toBe("Você pode pedir a conta depois do primeiro pedido.");
  });

  it("CHAM-02: descreve a forma de pagamento escolhida", () => {
    expect(textoDoPagamento("pix", null)).toBe("Pix");
    expect(textoDoPagamento("dinheiro", 10000)).toBe("Dinheiro, troco para R$\u00a0100,00");
    expect(textoDoPagamento("dinheiro", null)).toBe("Dinheiro");
  });
});

describe("centavosDoTexto", () => {
  it("CHAM-02: entende o valor do troco digitado em reais", () => {
    expect(centavosDoTexto("50")).toBe(5000);
    expect(centavosDoTexto("50,5")).toBe(5050);
    expect(centavosDoTexto("R$ 1.234,56")).toBe(123456);
    expect(centavosDoTexto("100.00")).toBe(10000);
    expect(centavosDoTexto(" 20 ")).toBe(2000);
  });

  it("recusa textos que não são valores", () => {
    expect(centavosDoTexto("")).toBeNull();
    expect(centavosDoTexto("abc")).toBeNull();
    expect(centavosDoTexto("10,999")).toBeNull();
    expect(centavosDoTexto("-5")).toBeNull();
  });
});

describe("contaFoiFechada", () => {
  it("CONTA-06: a conta fechou quando nenhum pedido deste celular aparece mais", () => {
    expect(contaFoiFechada([1, 2], [])).toBe(true);
    expect(contaFoiFechada([1, 2], [pedido(7, "recebido")])).toBe(true);
    expect(contaFoiFechada([1, 2], [pedido(2, "entregue")])).toBe(false);
    expect(contaFoiFechada([], [])).toBe(false);
  });
});

describe("listarNomes", () => {
  it("junta nomes em português", () => {
    expect(listarNomes(["A"])).toBe("A");
    expect(listarNomes(["A", "B", "C", "A"])).toBe("A, B e C");
  });
});
