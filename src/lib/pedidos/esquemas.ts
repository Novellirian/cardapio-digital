// Formato do envio do pedido e do chamado, conferido antes de chamar o banco (DT-14).
// O banco valida tudo de novo (DT-05): estes esquemas existem para recusar cedo o que a tela nunca envia.
import { z } from "zod";
import { LINHAS_MAXIMAS, OBSERVACAO_MAXIMA, QUANTIDADE_MAXIMA } from "@/lib/carrinho";

export const NOME_MAXIMO = 30;
export const OBSERVACAO_GERAL_MAXIMA = 280;

export const esquemaEnvio = z.object({
  chave: z.guid(),
  nome: z.string().trim().max(NOME_MAXIMO),
  observacao: z.string().trim().max(OBSERVACAO_GERAL_MAXIMA),
  totalEsperado: z.int().min(0),
  itens: z
    .array(
      z.object({
        produto_id: z.guid(),
        quantidade: z.int().min(1).max(QUANTIDADE_MAXIMA),
        observacao: z.string().max(OBSERVACAO_MAXIMA).nullable(),
        opcoes: z.array(z.guid()).max(60),
      }),
    )
    .min(1)
    .max(LINHAS_MAXIMAS),
});

export type Envio = z.infer<typeof esquemaEnvio>;

export const esquemaChamado = z.object({
  tipo: z.enum(["garcom", "conta"]),
  forma: z.enum(["cartao", "pix", "dinheiro"]).nullable(),
  trocoPara: z.int().positive().max(10_000_000).nullable(),
});

export type PedidoDeChamado = z.infer<typeof esquemaChamado>;

export const esquemaCodigo = z.string().min(1).max(100);
