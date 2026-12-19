import { describe, expect, it } from "vitest";
import {
  anuncioDasNovidades,
  contaEstaLonga,
  diaNoFuso,
  estaAtrasado,
  horaNoFuso,
  intervaloDoDia,
  mensagemDoFechamento,
  mensagemDoStatus,
  motivoParaNaoFechar,
  novidades,
  PROXIMO_PASSO,
  situacaoDaMesa,
  textoDoChamado,
} from "./mensagens";
import { htmlDaImpressao } from "./impressao";
import type { ChamadoDoPainel, DadosAtivos, PedidoDoPainel } from "./tipos";

const agora = Date.parse("2026-12-18T22:00:00Z");
const minutosAtras = (m: number) => new Date(agora - m * 60_000).toISOString();

const pedido = (dados: Partial<PedidoDoPainel> = {}): PedidoDoPainel => ({
  id: "p1",
  numero: 42,
  status: "recebido",
  mesa: "Mesa 3",
  comanda_id: "c1",
  cliente_nome: null,
  observacao: null,
  total_centavos: 4290,
  criado_em: minutosAtras(1),
  cancelado_por: null,
  motivo_cancelamento: null,
  itens: [],
  ...dados,
});

const chamado = (dados: Partial<ChamadoDoPainel> = {}): ChamadoDoPainel => ({
  id: "ch1",
  tipo: "garcom",
  mesa_id: "m1",
  mesa: "Mesa 3",
  forma_pagamento: null,
  troco_para_centavos: null,
  criado_em: minutosAtras(1),
  ...dados,
});

describe("quadro de pedidos", () => {
  it("STAT-01: cada status ativo tem um único próximo passo, sem voltar nem pular", () => {
    expect(PROXIMO_PASSO.recebido.status).toBe("em_preparo");
    expect(PROXIMO_PASSO.em_preparo.status).toBe("pronto");
    expect(PROXIMO_PASSO.pronto.status).toBe("entregue");
  });

  it("STAT-08: destaca o pedido Recebido há mais de 5 minutos", () => {
    expect(estaAtrasado(pedido({ criado_em: minutosAtras(5) }), agora)).toBe(false);
    expect(estaAtrasado(pedido({ criado_em: minutosAtras(6) }), agora)).toBe(true);
    expect(estaAtrasado(pedido({ status: "em_preparo", criado_em: minutosAtras(30) }), agora)).toBe(false);
  });

  it("PAIN-02: anuncia só os pedidos e chamados que chegaram desde a última leitura", () => {
    const antes: DadosAtivos = { pedidos: [pedido()], chamados: [], mesas: [] };
    const depois: DadosAtivos = {
      pedidos: [pedido({ status: "em_preparo" }), pedido({ id: "p2", numero: 43, mesa: "Mesa 5" })],
      chamados: [chamado({ tipo: "conta", mesa: "Mesa 1", forma_pagamento: "pix" })],
      mesas: [],
    };
    const chegaram = novidades(antes, depois);
    expect(chegaram.pedidos.map((p) => p.numero)).toEqual([43]);
    expect(anuncioDasNovidades(chegaram)).toBe("Novo pedido #0043, Mesa 5. Mesa 1 pediu a conta.");
    expect(novidades(depois, depois)).toEqual({ pedidos: [], chamados: [] });
  });

  it("STAT-02: explica que o pedido já tinha mudado em outra tela", () => {
    expect(mensagemDoStatus({ ok: false, erro: "ja_atualizado", status: "em_preparo" })).toBe(
      'Este pedido já estava como "Em preparo". O quadro foi atualizado.',
    );
    expect(mensagemDoStatus({ ok: false, erro: "motivo_obrigatorio" })).toContain("motivo");
  });
});

describe("mesas e contas", () => {
  const conta = (status: PedidoDoPainel["status"][]) => ({
    id: "c1",
    aberta_em: minutosAtras(30),
    total_centavos: 0,
    pedidos: status.map((s, i) => ({ numero: 40 + i, status: s, total_centavos: 1000 })),
  });

  it("CONTA-05: não deixa fechar com pedido em andamento e diz quais impedem", () => {
    expect(motivoParaNaoFechar(conta(["entregue", "cancelado"]))).toBeNull();
    expect(motivoParaNaoFechar(conta(["entregue", "pronto"]))).toContain("o pedido #0041 está em andamento");
    expect(motivoParaNaoFechar(conta(["recebido", "em_preparo", "entregue"]))).toContain(
      "os pedidos #0040 e #0041 estão em andamento",
    );
    expect(mensagemDoFechamento({ ok: false, erro: "pedidos_em_andamento", numeros: [7] })).toBe(
      "Ainda não dá para fechar: o pedido #0007 está em andamento.",
    );
  });

  it("CONTA-08: destaca a conta aberta há mais de 3 horas", () => {
    expect(contaEstaLonga({ aberta_em: minutosAtras(180) }, agora)).toBe(false);
    expect(contaEstaLonga({ aberta_em: minutosAtras(181) }, agora)).toBe(true);
  });

  it("PAIN-05: pedir a conta vem antes de chamar o garçom, que vem antes de ocupada", () => {
    const mesa = { id: "m1", conta: conta(["entregue"]) };
    expect(situacaoDaMesa({ id: "m1", conta: null }, [])).toBe("livre");
    expect(situacaoDaMesa(mesa, [])).toBe("ocupada");
    expect(situacaoDaMesa(mesa, [chamado()])).toBe("garcom");
    expect(situacaoDaMesa(mesa, [chamado(), chamado({ id: "ch2", tipo: "conta", forma_pagamento: "pix" })])).toBe("conta");
    expect(situacaoDaMesa(mesa, [chamado({ mesa_id: "outra" })])).toBe("ocupada");
  });

  it("CHAM-02: mostra a forma de pagamento e o troco do pedido de conta", () => {
    expect(textoDoChamado(chamado())).toBe("Chamou o garçom");
    expect(textoDoChamado(chamado({ tipo: "conta", forma_pagamento: "dinheiro", troco_para_centavos: 10000 }))).toBe(
      "Pediu a conta · Dinheiro, troco para R$\u00a0100,00",
    );
  });
});

describe("datas no fuso da loja", () => {
  it("PAIN-07: o dia do histórico vai da meia-noite à meia-noite no fuso da loja", () => {
    expect(intervaloDoDia("2026-12-18", "America/Sao_Paulo")).toEqual({
      inicio: "2026-12-18T03:00:00.000Z",
      fim: "2026-12-19T03:00:00.000Z",
    });
    // Dia de troca de horário: 23 horas.
    expect(intervaloDoDia("2026-03-08", "America/New_York")).toEqual({
      inicio: "2026-03-08T05:00:00.000Z",
      fim: "2026-03-09T04:00:00.000Z",
    });
    expect(intervaloDoDia("2026-12-31", "America/Sao_Paulo").fim).toBe("2027-01-01T03:00:00.000Z");
  });

  it("usa o dia e a hora do fuso da loja, não os do computador", () => {
    const quaseMeiaNoite = new Date("2026-12-19T02:30:00Z");
    expect(diaNoFuso(quaseMeiaNoite, "America/Sao_Paulo")).toBe("2026-12-18");
    expect(horaNoFuso(quaseMeiaNoite.toISOString(), "America/Sao_Paulo")).toBe("23:30");
  });
});

describe("impressão", () => {
  it("PAIN-06: imprime mesa, número, itens e total, escapando o que o cliente digitou", () => {
    const html = htmlDaImpressao(
      pedido({
        cliente_nome: "<Ana>",
        observacao: "Tudo junto",
        itens: [{ nome: "Smash", quantidade: 2, observacao: "sem cebola", total_centavos: 4290, opcoes: ["Ao ponto"] }],
      }),
      { nome: "Brasa & Fumaça Burger", fuso_horario: "America/Sao_Paulo" },
      "cupom",
      true,
    );
    expect(html).toContain("Mesa 3 · #0042");
    expect(html).toContain("2× Smash");
    expect(html).toContain("+ Ao ponto");
    expect(html).toContain("Obs.: sem cebola");
    expect(html).toContain("&lt;Ana&gt;");
    expect(html).not.toContain("<Ana>");
    expect(html).toContain("80mm");
    expect(html).toContain("Projeto demonstrativo");
    expect(htmlDaImpressao(pedido(), { nome: "Loja", fuso_horario: "America/Sao_Paulo" }, "folha", false)).toContain(
      "size: A4",
    );
  });
});
