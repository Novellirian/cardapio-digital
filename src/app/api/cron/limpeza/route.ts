import { autorizado, limparDemonstracao } from "@/lib/demonstracao/limpeza";
import { clienteSecreto } from "@/lib/supabase/secreto";

/**
 * Limpeza diária da demonstração (DEMO-09, DT-07), chamada pelo Vercel Cron (ver vercel.json).
 * Protegida por CRON_SECRET; sem ele, ninguém consegue disparar.
 */
export async function GET(request: Request) {
  if (!autorizado(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    const resultado = await limparDemonstracao(clienteSecreto());
    console.info("Limpeza da demonstração:", JSON.stringify(resultado));
    return Response.json({ ok: true, ...resultado });
  } catch (erro) {
    console.error("Falha na limpeza da demonstração:", erro);
    return Response.json({ ok: false }, { status: 500 });
  }
}
