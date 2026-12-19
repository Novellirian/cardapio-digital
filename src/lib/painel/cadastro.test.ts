import { afterEach, describe, expect, it, vi } from "vitest";
import { mensagemDoErro } from "./cadastro";
import { htmlDaFolhaDeQr } from "./folha-qr";
import { medidasReduzidas, problemaDoArquivo } from "./foto";
import { DIA_INTEIRO, ehDiaInteiro, linhasDaSemana, problemaDosHorarios, semanaDasLinhas, semanaVazia } from "./horarios";
import { mover } from "./ordem";
import { desenhoDoQr, linkDaMesa, svgDoQr } from "./qr";

describe("mover", () => {
  const lista = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("PAIN-09: sobe e desce um item trocando com o vizinho", () => {
    expect(mover(lista, "b", "subir")).toEqual(["b", "a", "c"]);
    expect(mover(lista, "b", "descer")).toEqual(["a", "c", "b"]);
  });

  it("PAIN-09: na ponta, ou com um id que não está na lista, nada muda", () => {
    expect(mover(lista, "a", "subir")).toEqual(["a", "b", "c"]);
    expect(mover(lista, "c", "descer")).toEqual(["a", "b", "c"]);
    expect(mover(lista, "z", "subir")).toEqual(["a", "b", "c"]);
  });
});

describe("foto do produto", () => {
  it("PAIN-11: aceita JPG, PNG e WebP e recusa outros formatos", () => {
    expect(problemaDoArquivo({ type: "image/jpeg", size: 3_000_000 })).toBeNull();
    expect(problemaDoArquivo({ type: "image/png", size: 100 })).toBeNull();
    expect(problemaDoArquivo({ type: "image/webp", size: 100 })).toBeNull();
    expect(problemaDoArquivo({ type: "image/gif", size: 100 })).toMatch(/JPG, PNG ou WebP/);
    expect(problemaDoArquivo({ type: "image/heic", size: 100 })).toMatch(/JPG, PNG ou WebP/);
  });

  it("PAIN-11: reduz para 1200 px no lado maior, mantendo a proporção", () => {
    expect(medidasReduzidas(4000, 3000)).toEqual({ largura: 1200, altura: 900 });
    expect(medidasReduzidas(1080, 1920)).toEqual({ largura: 675, altura: 1200 });
  });

  it("PAIN-11: não aumenta foto pequena", () => {
    expect(medidasReduzidas(800, 600)).toEqual({ largura: 800, altura: 600 });
  });
});

describe("horários", () => {
  it("HOR-01: lê as linhas do banco por dia, em ordem", () => {
    const semana = semanaDasLinhas([
      { dia_semana: 5, abre: "18:00:00", fecha: "02:00:00" },
      { dia_semana: 5, abre: "11:00:00", fecha: "15:00:00" },
      { dia_semana: 0, abre: "00:00:00", fecha: "24:00:00" },
    ]);
    expect(semana[5]).toEqual([
      { abre: "11:00", fecha: "15:00" },
      { abre: "18:00", fecha: "02:00" },
    ]);
    expect(ehDiaInteiro(semana[0])).toBe(true);
    expect(semana[1]).toEqual([]);
  });

  it("HOR-01: aceita dois intervalos no mesmo dia e devolve no formato do banco", () => {
    const semana = semanaVazia();
    semana[5] = [
      { abre: "11:00", fecha: "15:00" },
      { abre: "18:00", fecha: "02:00" },
    ];
    semana[6] = [{ abre: "11:00", fecha: "23:00" }];
    expect(problemaDosHorarios(semana)).toBeNull();
    expect(linhasDaSemana(semana)).toEqual([
      { dia_semana: 5, abre: "11:00", fecha: "15:00" },
      { dia_semana: 5, abre: "18:00", fecha: "02:00" },
      { dia_semana: 6, abre: "11:00", fecha: "23:00" },
    ]);
  });

  it("HOR-01: recusa intervalos que se sobrepõem no mesmo dia", () => {
    const semana = semanaVazia();
    semana[1] = [
      { abre: "11:00", fecha: "15:00" },
      { abre: "14:00", fecha: "18:00" },
    ];
    expect(problemaDosHorarios(semana)).toMatch(/^Segunda: os horários .* se sobrepõem\.$/);
  });

  it("HOR-02: o horário que passa da meia-noite não pode invadir o do dia seguinte", () => {
    const semana = semanaVazia();
    semana[6] = [{ abre: "18:00", fecha: "02:00" }];
    semana[0] = [{ abre: "01:00", fecha: "05:00" }];
    expect(problemaDosHorarios(semana)).toMatch(/continua no dia seguinte/);
  });

  it("HOR-02: sábado até 2h e domingo dia inteiro se sobrepõem; segunda dia inteiro e terça cedo, não", () => {
    const sobrepoe = semanaVazia();
    sobrepoe[6] = [{ abre: "18:00", fecha: "02:00" }];
    sobrepoe[0] = [DIA_INTEIRO];
    expect(problemaDosHorarios(sobrepoe)).toBe(
      "Sábado 18h–2h e domingo (dia inteiro) se sobrepõem: o horário que passa da meia-noite continua no dia seguinte.",
    );

    const separado = semanaVazia();
    separado[1] = [DIA_INTEIRO];
    separado[2] = [{ abre: "00:00", fecha: "03:00" }];
    expect(problemaDosHorarios(separado)).toBeNull();
  });

  it("HOR-01: recusa hora vazia e abertura igual ao fechamento", () => {
    const vazia = semanaVazia();
    vazia[3] = [{ abre: "", fecha: "15:00" }];
    expect(problemaDosHorarios(vazia)).toBe("Quarta: preencha a hora de abrir e a de fechar.");

    const igual = semanaVazia();
    igual[4] = [{ abre: "18:00", fecha: "18:00" }];
    expect(problemaDosHorarios(igual)).toBe("Quinta: a hora de abrir e a de fechar não podem ser iguais.");
  });

  it("HOR-02: dia inteiro todos os dias é válido", () => {
    const semana = semanaVazia().map(() => [DIA_INTEIRO]);
    expect(problemaDosHorarios(semana)).toBeNull();
  });
});

describe("QR code da mesa", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("MESA-01: o link leva o código da mesa, nunca o nome", () => {
    vi.stubEnv("NEXT_PUBLIC_URL_SITE", "");
    expect(linkDaMesa("Ab3xY9", "http://localhost:3000")).toBe("http://localhost:3000/mesa/Ab3xY9");
  });

  it("MESA-01: usa o endereço do site configurado quando existe", () => {
    vi.stubEnv("NEXT_PUBLIC_URL_SITE", "https://exemplo.com.br/");
    expect(linkDaMesa("abc", "http://localhost:3000")).toBe("https://exemplo.com.br/mesa/abc");
  });

  it("MESA-02: desenha um QR quadrado com borda", () => {
    const { tamanho, caminho } = desenhoDoQr("https://exemplo.com.br/mesa/abc");
    // Versão 2 ou 3 (25 ou 29 módulos) mais 2 de borda de cada lado.
    expect([29, 33]).toContain(tamanho);
    expect(caminho.startsWith("M")).toBe(true);
    // A borda fica em branco: nenhum módulo na coluna 0.
    expect(caminho).not.toMatch(/M0 /);
  });

  it("MESA-02: o SVG escapa o rótulo", () => {
    const svg = svgDoQr("abc", 'Mesa "<1>"');
    expect(svg).toContain('aria-label="Mesa &quot;&lt;1&gt;&quot;"');
    expect(svg).not.toContain("<1>");
  });

  it("MESA-02: a folha traz uma etiqueta por mesa, com o nome e o aviso de demonstração", () => {
    const html = htmlDaFolhaDeQr(
      "Brasa & Fumaça",
      [
        { nome: "Mesa 1", link: "https://x/mesa/a" },
        { nome: "Mesa <2>", link: "https://x/mesa/b" },
      ],
      true,
    );
    expect(html.match(/class="etiqueta"/g)).toHaveLength(2);
    expect(html).toContain("<h1>Mesa &lt;2&gt;</h1>");
    expect(html).toContain("Brasa &amp; Fumaça");
    expect(html).toContain("Projeto demonstrativo");
    expect(htmlDaFolhaDeQr("Loja", [{ nome: "Mesa 1", link: "x" }], false)).not.toContain("Projeto demonstrativo");
  });
});

describe("mensagemDoErro", () => {
  it("PAIN-10: nome repetido e item em uso viram texto simples", () => {
    expect(mensagemDoErro({ code: "23505" }, { repetido: "Já existe uma mesa com esse nome." })).toBe(
      "Já existe uma mesa com esse nome.",
    );
    expect(mensagemDoErro({ code: "23503" }, { emUso: "Mova os produtos antes." })).toBe("Mova os produtos antes.");
  });

  it("MESA-05: mesa com a conta aberta não é desativada", () => {
    expect(mensagemDoErro({ code: "P0001", message: "mesa_com_conta_aberta" })).toMatch(/Feche a conta/);
  });

  it("sem detalhe técnico para erros desconhecidos", () => {
    expect(mensagemDoErro({ code: "XX000", message: "boom" })).toBe(
      "Não foi possível salvar agora. Confira a internet e tente de novo.",
    );
  });
});
