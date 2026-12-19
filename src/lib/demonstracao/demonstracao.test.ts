import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/tipos-banco";
import { entrarNaDemonstracao } from "./entrar";
import { autorizado, limparDemonstracao, removerFotosDaLoja } from "./limpeza";
import { textoDaValidade } from "./textos";

type Cliente = SupabaseClient<Database>;
const FUSO = "America/Sao_Paulo";

function clienteFalso({
  sessao = null as null | { user: { is_anonymous: boolean } },
  usuarioValido = true,
  login = { status: 200 },
  resposta = { ok: true, loja_id: "l1", criada: true } as Record<string, unknown>,
} = {}) {
  const auth = {
    getSession: vi.fn(async () => ({ data: { session: sessao } })),
    getUser: vi.fn(async () => ({ error: usuarioValido ? null : { status: 403 } })),
    signOut: vi.fn(async () => ({ error: null })),
    signInAnonymously: vi.fn(async () =>
      login.status === 200
        ? { data: { session: { user: { is_anonymous: true } } }, error: null }
        : { data: { session: null }, error: { status: login.status } },
    ),
  };
  const rpc = vi.fn(async () => ({ data: resposta, error: null }));
  return { cliente: { auth, rpc } as unknown as Cliente, auth, rpc };
}

describe("entrarNaDemonstracao", () => {
  it("DEMO-03: sem sessão, entra como visitante e cria a loja de teste", async () => {
    const { cliente, auth, rpc } = clienteFalso();
    expect(await entrarNaDemonstracao(cliente)).toEqual({ ok: true, equipe: false });
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
    expect(rpc).toHaveBeenCalledWith("criar_loja_teste", { p_criar_outra: false });
  });

  it("DEMO-04: o visitante que volta usa a mesma sessão, sem novo login", async () => {
    const { cliente, auth } = clienteFalso({ sessao: { user: { is_anonymous: true } } });
    expect(await entrarNaDemonstracao(cliente)).toEqual({ ok: true, equipe: false });
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it("DEMO-03: com a conta da equipe aberta, vai direto para o painel", async () => {
    const { cliente, rpc } = clienteFalso({ sessao: { user: { is_anonymous: false } } });
    expect(await entrarNaDemonstracao(cliente)).toEqual({ ok: true, equipe: true });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("DEMO-09: visitante apagado pela limpeza ganha uma sessão nova", async () => {
    const { cliente, auth } = clienteFalso({ sessao: { user: { is_anonymous: true } }, usuarioValido: false });
    expect(await entrarNaDemonstracao(cliente)).toEqual({ ok: true, equipe: false });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  });

  it("DEMO-05, DEMO-10: loja vencida e demonstração cheia voltam como motivo", async () => {
    expect(await entrarNaDemonstracao(clienteFalso({ resposta: { ok: false, erro: "loja_expirada" } }).cliente)).toEqual({
      ok: false,
      erro: "loja_expirada",
    });
    expect(
      await entrarNaDemonstracao(clienteFalso({ resposta: { ok: false, erro: "demonstracao_cheia" } }).cliente),
    ).toEqual({ ok: false, erro: "demonstracao_cheia" });
  });

  it("DEMO-05: 'Criar outra' pede uma loja nova ao banco", async () => {
    const { cliente, rpc } = clienteFalso();
    await entrarNaDemonstracao(cliente, true);
    expect(rpc).toHaveBeenCalledWith("criar_loja_teste", { p_criar_outra: true });
  });

  it("muitos logins seguidos do mesmo aparelho viram uma mensagem própria", async () => {
    expect(await entrarNaDemonstracao(clienteFalso({ login: { status: 429 } }).cliente)).toEqual({
      ok: false,
      erro: "muitas_tentativas",
    });
  });

  it("DEMO-04: dois pedidos ao mesmo tempo fazem um login só", async () => {
    const { cliente, auth } = clienteFalso();
    const [a, b] = await Promise.all([entrarNaDemonstracao(cliente), entrarNaDemonstracao(cliente)]);
    expect(a).toEqual(b);
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  });
});

describe("textoDaValidade", () => {
  const agora = new Date("2026-12-19T15:00:00Z"); // 12:00 em São Paulo

  it("DEMO-05: diz até quando a loja de teste vale", () => {
    expect(textoDaValidade("2026-12-19T20:30:00Z", agora, FUSO)).toBe("hoje às 17:30");
    expect(textoDaValidade("2026-12-20T14:59:00Z", agora, FUSO)).toBe("amanhã às 11:59");
    expect(textoDaValidade("2026-12-22T14:59:00Z", agora, FUSO)).toBe("22/12 às 11:59");
  });
});

describe("rota de limpeza", () => {
  it("DEMO-09: só aceita o cabeçalho com o segredo certo", () => {
    expect(autorizado("Bearer segredo-123", "segredo-123")).toBe(true);
    expect(autorizado("Bearer segredo-124", "segredo-123")).toBe(false);
    expect(autorizado("segredo-123", "segredo-123")).toBe(false);
    expect(autorizado(null, "segredo-123")).toBe(false);
    // Sem segredo configurado, ninguém entra.
    expect(autorizado("Bearer ", undefined)).toBe(false);
    expect(autorizado("Bearer undefined", undefined)).toBe(false);
  });

  function storageFalso(paginas: string[][]) {
    const list = vi.fn(async () => ({ data: (paginas.shift() ?? []).map((name) => ({ id: name, name })), error: null }));
    const remove = vi.fn(async () => ({ error: null }));
    return { storage: { from: () => ({ list, remove }) }, list, remove };
  }

  it("DEMO-09: remove todas as fotos da pasta da loja, em lotes", async () => {
    const lote = Array.from({ length: 1000 }, (_, i) => `f${i}.webp`);
    const { storage, remove } = storageFalso([lote, ["ultima.webp"]]);
    const total = await removerFotosDaLoja({ storage } as unknown as Cliente, "loja-1");
    expect(total).toBe(1001);
    expect(remove).toHaveBeenCalledTimes(2);
    expect(remove).toHaveBeenLastCalledWith(["loja-1/ultima.webp"]);
  });

  it("DEMO-09: apaga as fotos de cada loja que o banco apagou", async () => {
    const { storage, remove } = storageFalso([["a.webp"], ["b.webp", "c.webp"]]);
    const rpc = vi.fn(async () => ({
      data: { ok: true, lojas: ["l1", "l2"], usuarios: 3, contas_modelo: 1, chamados_modelo: 0 },
      error: null,
    }));
    const resultado = await limparDemonstracao({ rpc, storage } as unknown as Cliente);
    expect(rpc).toHaveBeenCalledWith("limpar_demo");
    expect(resultado).toEqual({ lojas: 2, fotos: 3, usuarios: 3, contasDaLojaModelo: 1, chamadosDaLojaModelo: 0 });
    expect(remove).toHaveBeenCalledWith(["l2/b.webp", "l2/c.webp"]);
  });
});
