import { avisoDaSituacao } from "@/lib/horario";
import type { Cardapio } from "@/lib/cardapio/tipos";
import { AvisoDemonstracao, AvisoSoConsulta, CabecalhoLoja } from "./cabecalho-loja";
import { CardapioCliente } from "./cardapio-cliente";
import type { ModoCardapio } from "./dialogo-produto";

type Props = {
  cardapio: Cardapio;
  /** Código da mesa do QR code; sem ele o cardápio é só para consulta (CARD-10). */
  codigoMesa: string | null;
};

/** Cardápio completo, montado no servidor com os dados do banco. */
export function PaginaCardapio({ cardapio, codigoMesa }: Props) {
  const { loja, situacao, categorias } = cardapio;
  const ehDemonstracao = loja.tipo !== "real";
  const aviso = avisoDaSituacao(situacao, loja.horarios, ehDemonstracao, new Date());
  const mesa = codigoMesa && cardapio.mesa ? { codigo: codigoMesa, nome: cardapio.mesa.nome } : null;

  const modo: ModoCardapio = mesa
    ? {
        tipo: "pedido",
        aceitaPedidos: situacao.aceita_pedidos,
        motivoBloqueio: situacao.aceita_pedidos
          ? null
          : aviso.estado !== "fechada"
            ? aviso.detalhe
            : situacao.proxima_abertura
              ? `A loja está fechada. ${aviso.detalhe}.`
              : "A loja está fechada no momento.",
      }
    : { tipo: "consulta" };

  return (
    <main id="conteudo">
      <CabecalhoLoja
        loja={loja}
        mesaNome={mesa?.nome ?? null}
        aviso={aviso}
        pedidosHref={mesa ? `/mesa/${mesa.codigo}/pedidos` : undefined}
      />
      <div className="space-y-3 pb-6">
        {mesa ? null : <AvisoSoConsulta />}
        {mesa && loja.tipo === "modelo" ? <AvisoDemonstracao /> : null}
      </div>
      {categorias.length > 0 ? (
        <CardapioCliente categorias={categorias} modo={modo} mesa={mesa} />
      ) : (
        <p className="mx-auto max-w-5xl px-5 py-16 text-center text-fumaca sm:px-8">
          O cardápio ainda está sendo preparado. Peça ajuda à equipe.
        </p>
      )}
    </main>
  );
}
