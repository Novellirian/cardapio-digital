// Textos da loja de teste (DEMO-05).
import { diaNoFuso, horaNoFuso } from "@/lib/painel/mensagens";

/** Até quando a loja de teste vale: "hoje às 14:30", "amanhã às 09:10" ou "19/12 às 14:30". */
export function textoDaValidade(expiraEm: string, agora: Date, fuso: string): string {
  const fim = new Date(expiraEm);
  const hora = horaNoFuso(expiraEm, fuso);
  const dia = diaNoFuso(fim, fuso);
  if (dia === diaNoFuso(agora, fuso)) return `hoje às ${hora}`;
  if (dia === diaNoFuso(new Date(agora.getTime() + 86_400_000), fuso)) return `amanhã às ${hora}`;
  const data = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, day: "2-digit", month: "2-digit" }).format(fim);
  return `${data} às ${hora}`;
}
