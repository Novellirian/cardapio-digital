"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { clienteDoNavegador } from "@/lib/supabase/navegador";

/** Login da equipe por e-mail e senha (PAIN-01). As contas são criadas pela plataforma (DT-18). */
export function FormEntrar() {
  const router = useRouter();
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const email = useRef<HTMLInputElement>(null);

  // Quem já entrou vai direto para o painel.
  useEffect(() => {
    void clienteDoNavegador()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) router.replace("/painel");
      });
    router.prefetch("/painel");
  }, [router]);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (entrando) return;
    const dados = new FormData(evento.currentTarget);
    const valorEmail = String(dados.get("email") ?? "").trim();
    const senha = String(dados.get("senha") ?? "");
    if (!valorEmail || !senha) {
      setErro("Preencha o e-mail e a senha.");
      email.current?.focus();
      return;
    }
    setEntrando(true);
    setErro(null);
    try {
      const { error } = await clienteDoNavegador().auth.signInWithPassword({ email: valorEmail, password: senha });
      if (error) {
        setErro(
          error.code === "invalid_credentials" || error.status === 400
            ? "E-mail ou senha incorretos."
            : "Não foi possível entrar agora. Confira a internet e tente de novo.",
        );
        setEntrando(false);
        return;
      }
      router.replace("/painel");
    } catch {
      setErro("Não foi possível entrar agora. Confira a internet e tente de novo.");
      setEntrando(false);
    }
  }

  return (
    <form onSubmit={entrar} noValidate className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="block text-sm font-semibold text-creme">
          E-mail
        </label>
        <input
          ref={email}
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          spellCheck={false}
          required
          aria-describedby={erro ? "erro-entrar" : undefined}
          className="mt-1.5 h-12 w-full rounded-xl border border-border bg-carvao px-4 text-base text-creme"
        />
      </div>
      <div>
        <label htmlFor="senha" className="block text-sm font-semibold text-creme">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={erro ? "erro-entrar" : undefined}
          className="mt-1.5 h-12 w-full rounded-xl border border-border bg-carvao px-4 text-base text-creme"
        />
      </div>
      <p id="erro-entrar" role="alert" className="text-sm font-medium text-destructive empty:hidden">
        {erro}
      </p>
      <Button type="submit" size="lg" className="w-full" aria-disabled={entrando}>
        {entrando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
