import { describe, expect, it } from "vitest";
import { abertaVinteEQuatroHoras, avisoDaSituacao, textoProximaAbertura } from "./horario";
import type { Horario, Situacao } from "./cardapio/tipos";

const fuso = "America/Sao_Paulo";
// Quarta-feira, 16/12/2026, 15h00 em São Paulo (18h00 UTC).
const agora = new Date("2026-12-16T18:00:00Z");

const diaInteiro: Horario[] = Array.from({ length: 7 }, (_, d) => ({ dia_semana: d, abre: "00:00", fecha: "24:00" }));

function situacao(parcial: Partial<Situacao>): Situacao {
  return { aberta: true, pausada: false, aceita_pedidos: true, proxima_abertura: null, fuso_horario: fuso, ...parcial };
}

describe("textoProximaAbertura", () => {
  it("HOR-04: abre hoje", () => {
    expect(textoProximaAbertura("2026-12-16T21:00:00Z", agora, fuso)).toBe("Abre hoje às 18h");
  });

  it("HOR-04: abre amanhã, com minutos", () => {
    expect(textoProximaAbertura("2026-12-17T14:30:00Z", agora, fuso)).toBe("Abre amanhã às 11h30");
  });

  it("HOR-04: abre em outro dia da semana", () => {
    expect(textoProximaAbertura("2026-12-18T21:00:00Z", agora, fuso)).toBe("Abre sexta às 18h");
  });

  it("HOR-03: usa o fuso da loja, não o UTC", () => {
    // 01h30 UTC de quinta ainda é quarta, 22h30, em São Paulo.
    expect(textoProximaAbertura("2026-12-17T01:30:00Z", agora, fuso)).toBe("Abre hoje às 22h30");
  });

  it("HOR-04: sem horário cadastrado", () => {
    expect(textoProximaAbertura(null, agora, fuso)).toBe("Fechado no momento");
  });
});

describe("avisoDaSituacao", () => {
  it("HOR-08: loja da demonstração mostra o horário de 24 horas", () => {
    expect(avisoDaSituacao(situacao({}), diaInteiro, true, agora)).toEqual({
      estado: "aberta",
      titulo: "Aberto agora",
      detalhe: "Horário de demonstração: aberto 24 horas",
    });
  });

  it("HOR-04: loja fechada mostra a próxima abertura", () => {
    const aviso = avisoDaSituacao(
      situacao({ aberta: false, aceita_pedidos: false, proxima_abertura: "2026-12-16T21:00:00Z" }),
      [],
      false,
      agora,
    );
    expect(aviso).toEqual({ estado: "fechada", titulo: "Fechado agora", detalhe: "Abre hoje às 18h" });
  });

  it("HOR-05: pedidos pausados dentro do horário", () => {
    const aviso = avisoDaSituacao(situacao({ pausada: true, aceita_pedidos: false }), diaInteiro, true, agora);
    expect(aviso.estado).toBe("pausada");
    expect(aviso.detalhe).toBe("A cozinha não está recebendo pedidos agora. Se precisar, chame o garçom.");
  });

  it("loja aberta com horário comum não mostra detalhe", () => {
    const horarios = [{ dia_semana: 3, abre: "11:00", fecha: "23:00" }];
    expect(avisoDaSituacao(situacao({}), horarios, false, agora).detalhe).toBeNull();
  });
});

describe("abertaVinteEQuatroHoras", () => {
  it("HOR-02: exige todos os dias de 00:00 a 24:00", () => {
    expect(abertaVinteEQuatroHoras(diaInteiro)).toBe(true);
    expect(abertaVinteEQuatroHoras(diaInteiro.slice(1))).toBe(false);
  });
});
