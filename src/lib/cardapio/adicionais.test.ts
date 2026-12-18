import { describe, expect, it } from "vitest";
import {
  alternarOpcao,
  opcoesEscolhidas,
  precoUnitario,
  primeiroGrupoPendente,
  situacaoDosGrupos,
  textoDaRegra,
  textoDoQueFalta,
} from "./adicionais";
import type { Grupo, Produto } from "./tipos";

const ponto: Grupo = {
  id: "ponto",
  nome: "Ponto da carne",
  minimo: 1,
  maximo: 1,
  opcoes: [
    { id: "mal", nome: "Mal passado", preco_centavos: 0, esgotado: false },
    { id: "ao-ponto", nome: "Ao ponto", preco_centavos: 0, esgotado: false },
  ],
};

const turbine: Grupo = {
  id: "turbine",
  nome: "Turbine seu burger",
  minimo: 0,
  maximo: 2,
  opcoes: [
    { id: "bacon", nome: "Bacon extra", preco_centavos: 600, esgotado: false },
    { id: "cheddar", nome: "Cheddar extra", preco_centavos: 400, esgotado: false },
    { id: "ovo", nome: "Ovo frito", preco_centavos: 300, esgotado: true },
    { id: "picles", nome: "Picles", preco_centavos: 200, esgotado: false },
  ],
};

const burger: Produto = {
  id: "burger",
  nome: "Fumaça Bacon",
  descricao: null,
  preco_centavos: 3890,
  foto_path: null,
  esgotado: false,
  grupos: [ponto, turbine],
};

describe("textoDaRegra", () => {
  it("CARD-06: escolha única, até N, exata e faixa", () => {
    expect(textoDaRegra(ponto)).toBe("Escolha 1");
    expect(textoDaRegra(turbine)).toBe("Escolha até 2");
    expect(textoDaRegra({ ...turbine, minimo: 2, maximo: 2 })).toBe("Escolha 2");
    expect(textoDaRegra({ ...turbine, minimo: 1, maximo: 3 })).toBe("Escolha de 1 a 3");
  });
});

describe("alternarOpcao", () => {
  it("CARD-06: escolha única troca a opção", () => {
    let escolhas = alternarOpcao({}, ponto, ponto.opcoes[0]);
    escolhas = alternarOpcao(escolhas, ponto, ponto.opcoes[1]);
    expect(escolhas.ponto).toEqual(["ao-ponto"]);
  });

  it("CARD-06: escolha única obrigatória não fica vazia ao clicar de novo", () => {
    const escolhas = alternarOpcao({ ponto: ["mal"] }, ponto, ponto.opcoes[0]);
    expect(escolhas.ponto).toEqual(["mal"]);
  });

  it("escolha única opcional pode ser desmarcada", () => {
    const opcional = { ...ponto, minimo: 0 };
    const escolhas = alternarOpcao({ ponto: ["mal"] }, opcional, opcional.opcoes[0]);
    expect(escolhas.ponto).toEqual([]);
  });

  it("CARR-06: não passa do máximo do grupo", () => {
    let escolhas = alternarOpcao({}, turbine, turbine.opcoes[0]);
    escolhas = alternarOpcao(escolhas, turbine, turbine.opcoes[1]);
    escolhas = alternarOpcao(escolhas, turbine, turbine.opcoes[3]);
    expect(escolhas.turbine).toEqual(["bacon", "cheddar"]);
    expect(situacaoDosGrupos([turbine], escolhas)[0].noMaximo).toBe(true);
  });

  it("CARD-07: opção esgotada não pode ser escolhida", () => {
    expect(alternarOpcao({}, turbine, turbine.opcoes[2])).toEqual({});
  });

  it("CARR-03: guarda as opções na ordem do cardápio, para a mesma combinação virar a mesma linha", () => {
    let escolhas = alternarOpcao({}, turbine, turbine.opcoes[3]);
    escolhas = alternarOpcao(escolhas, turbine, turbine.opcoes[0]);
    expect(escolhas.turbine).toEqual(["bacon", "picles"]);
  });

  it("desmarca uma opção já escolhida", () => {
    expect(alternarOpcao({ turbine: ["bacon"] }, turbine, turbine.opcoes[0]).turbine).toEqual([]);
  });
});

describe("grupo obrigatório pendente", () => {
  it("CARR-06: aponta o primeiro grupo obrigatório sem escolha", () => {
    expect(primeiroGrupoPendente(burger.grupos, {})?.id).toBe("ponto");
    expect(primeiroGrupoPendente(burger.grupos, { ponto: ["mal"] })).toBeNull();
  });

  it("CARR-06: explica o que falta", () => {
    expect(textoDoQueFalta(ponto, 0)).toBe("Escolha uma opção em “Ponto da carne”.");
    expect(textoDoQueFalta({ ...turbine, minimo: 2 }, 0)).toBe("Escolha mais 2 opções em “Turbine seu burger”.");
    expect(textoDoQueFalta({ ...turbine, minimo: 2 }, 1)).toBe("Escolha mais 1 opção em “Turbine seu burger”.");
  });
});

describe("preço do item", () => {
  it("CARR-05: produto + soma das opções", () => {
    const escolhas = { ponto: ["mal"], turbine: ["bacon", "cheddar"] };
    expect(precoUnitario(burger, escolhas)).toBe(3890 + 600 + 400);
  });

  it("lista as opções escolhidas com o nome do grupo", () => {
    expect(opcoesEscolhidas(burger, { turbine: ["cheddar"], ponto: ["ao-ponto"] })).toEqual([
      { id: "ao-ponto", nome: "Ao ponto", preco_centavos: 0, grupo: "Ponto da carne" },
      { id: "cheddar", nome: "Cheddar extra", preco_centavos: 400, grupo: "Turbine seu burger" },
    ]);
  });
});
