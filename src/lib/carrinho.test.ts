import { describe, expect, it } from "vitest";
import {
  LINHAS_MAXIMAS,
  VALIDADE_MS,
  adicionarLinha,
  aplicarPrecos,
  itensParaEnvio,
  alterarQuantidade,
  descartarVencidos,
  precoDaLinha,
  quantidadeDeItens,
  removerLinha,
  totalDoCarrinho,
  type LinhaCarrinho,
  type NovaLinha,
} from "./carrinho";

const bacon = { id: "bacon", nome: "Bacon extra", preco_centavos: 600, grupo: "Turbine" };
const cheddar = { id: "cheddar", nome: "Cheddar extra", preco_centavos: 400, grupo: "Turbine" };

function nova(parcial: Partial<NovaLinha> = {}): NovaLinha {
  return {
    produtoId: "burger",
    nome: "Fumaça Bacon",
    fotoPath: null,
    precoProdutoCentavos: 3890,
    opcoes: [],
    observacao: "",
    quantidade: 1,
    ...parcial,
  };
}

describe("preço", () => {
  it("CARR-05: (produto + opções) × quantidade", () => {
    expect(precoDaLinha({ precoProdutoCentavos: 3890, opcoes: [bacon, cheddar], quantidade: 2 })).toBe(
      (3890 + 600 + 400) * 2,
    );
  });

  it("CARR-05: o total é a soma das linhas, sem taxa", () => {
    let linhas = adicionarLinha([], nova({ quantidade: 2 })).linhas;
    linhas = adicionarLinha(linhas, nova({ produtoId: "batata", precoProdutoCentavos: 1690 })).linhas;
    expect(totalDoCarrinho(linhas)).toBe(3890 * 2 + 1690);
    expect(quantidadeDeItens(linhas)).toBe(3);
  });
});

describe("linhas", () => {
  it("CARR-03: a mesma combinação soma a quantidade", () => {
    const primeira = adicionarLinha([], nova({ opcoes: [bacon, cheddar], observacao: "Sem cebola" }));
    const segunda = adicionarLinha(primeira.linhas, nova({ opcoes: [cheddar, bacon], observacao: " sem  cebola " }));
    expect(segunda.tipo).toBe("somada");
    expect(segunda.linhas).toHaveLength(1);
    expect(segunda.linhas[0].quantidade).toBe(2);
  });

  it("CARR-03: opção ou observação diferente vira outra linha", () => {
    let linhas = adicionarLinha([], nova({ opcoes: [bacon] })).linhas;
    linhas = adicionarLinha(linhas, nova({ opcoes: [cheddar] })).linhas;
    linhas = adicionarLinha(linhas, nova({ opcoes: [bacon], observacao: "Bem quente" })).linhas;
    expect(linhas).toHaveLength(3);
  });

  it("CARR-04: quantidade de 1 a 20 por linha", () => {
    const linhas = adicionarLinha([], nova({ quantidade: 15 })).linhas;
    expect(adicionarLinha(linhas, nova({ quantidade: 6 })).tipo).toBe("limite_quantidade");
    const chave = linhas[0].chave;
    expect(alterarQuantidade(linhas, chave, 50)[0].quantidade).toBe(20);
    expect(alterarQuantidade(linhas, chave, 0)[0].quantidade).toBe(1);
  });

  it("CARR-04: no máximo 30 linhas", () => {
    let linhas: LinhaCarrinho[] = [];
    for (let i = 0; i < LINHAS_MAXIMAS; i++) {
      linhas = adicionarLinha(linhas, nova({ produtoId: `p${i}` })).linhas;
    }
    const resultado = adicionarLinha(linhas, nova({ produtoId: "mais-um" }));
    expect(resultado.tipo).toBe("limite_linhas");
    expect(resultado.linhas).toHaveLength(LINHAS_MAXIMAS);
  });

  it("CARR-04: observação limitada a 140 caracteres", () => {
    const linhas = adicionarLinha([], nova({ observacao: "a".repeat(200) })).linhas;
    expect(linhas[0].observacao).toHaveLength(140);
  });

  it("remove uma linha", () => {
    const linhas = adicionarLinha([], nova()).linhas;
    expect(removerLinha(linhas, linhas[0].chave)).toEqual([]);
  });
});

describe("validade", () => {
  it("CARR-02: descarta o carrinho 12 horas depois da última alteração", () => {
    const agora = Date.UTC(2026, 11, 18, 12);
    const linhas = adicionarLinha([], nova()).linhas;
    const carrinhos = {
      recente: { mesaNome: "Mesa 1", linhas, atualizadoEm: agora - VALIDADE_MS },
      vencido: { mesaNome: "Mesa 2", linhas, atualizadoEm: agora - VALIDADE_MS - 1 },
      vazio: { mesaNome: "Mesa 3", linhas: [], atualizadoEm: agora },
    };
    expect(Object.keys(descartarVencidos(carrinhos, agora))).toEqual(["recente"]);
  });
});

describe("envio do carrinho", () => {
  const linha = (preco: number, opcoes: { id: string; preco: number }[]): LinhaCarrinho => ({
    chave: `p|${opcoes.map((o) => o.id).join(",")}|`,
    produtoId: "p",
    nome: "Produto",
    fotoPath: null,
    precoProdutoCentavos: preco,
    opcoes: opcoes.map((o) => ({ id: o.id, nome: o.id, preco_centavos: o.preco, grupo: "G" })),
    observacao: "",
    quantidade: 2,
  });

  it("PED-05: troca os preços pelos atuais da loja, linha por linha", () => {
    const linhas = [linha(1000, [{ id: "a", preco: 100 }]), linha(500, [])];
    const atualizadas = aplicarPrecos(linhas, [{ indice: 0, preco_produto_centavos: 1200, opcoes: { a: 300 } }]);
    expect(precoDaLinha(atualizadas[0])).toBe((1200 + 300) * 2);
    expect(atualizadas[1]).toBe(linhas[1]);
  });

  it("PED-02: envia produto, quantidade, observação e opções", () => {
    expect(itensParaEnvio([linha(1000, [{ id: "a", preco: 0 }])])).toEqual([
      { produto_id: "p", quantidade: 2, observacao: null, opcoes: ["a"] },
    ]);
  });
});
