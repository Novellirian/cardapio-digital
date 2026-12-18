// Textos de horário mostrados ao cliente (HOR-04, HOR-05, HOR-08).
import type { Horario, Situacao } from "./cardapio/tipos";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Data local (ano, mês, dia) e hora no fuso da loja. */
function partesNoFuso(data: Date, fuso: string) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(data);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? "";
  const semana = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(valor("weekday"));
  return {
    dia: Date.UTC(Number(valor("year")), Number(valor("month")) - 1, Number(valor("day"))),
    hora: Number(valor("hour")),
    minuto: Number(valor("minute")),
    semana,
  };
}

/** "18h", "18h30", "0h". */
export function textoDaHora(hora: number, minuto: number): string {
  return minuto === 0 ? `${hora}h` : `${hora}h${String(minuto).padStart(2, "0")}`;
}

/**
 * Próxima abertura em linguagem simples (HOR-04):
 * "Abre hoje às 18h", "Abre amanhã às 11h" ou "Abre sexta às 18h".
 * Sem horário cadastrado: "Fechado no momento".
 */
export function textoProximaAbertura(proxima: string | null, agora: Date, fuso: string): string {
  if (!proxima) return "Fechado no momento";
  const abre = partesNoFuso(new Date(proxima), fuso);
  const hoje = partesNoFuso(agora, fuso);
  const dias = Math.round((abre.dia - hoje.dia) / 86_400_000);
  const quando = dias <= 0 ? "hoje" : dias === 1 ? "amanhã" : DIAS[abre.semana];
  return `Abre ${quando} às ${textoDaHora(abre.hora, abre.minuto)}`;
}

/** Todos os dias de 00:00 a 24:00 (HOR-02, HOR-08). */
export function abertaVinteEQuatroHoras(horarios: Horario[]): boolean {
  const dias = new Set(
    horarios.filter((h) => h.abre === "00:00" && h.fecha === "24:00").map((h) => h.dia_semana),
  );
  return dias.size === 7;
}

export type AvisoSituacao = {
  estado: "aberta" | "pausada" | "fechada";
  titulo: string;
  detalhe: string | null;
};

/** O que mostrar no topo do cardápio sobre a situação da loja (CARD-01, HOR-04, HOR-05, HOR-08). */
export function avisoDaSituacao(
  situacao: Situacao,
  horarios: Horario[],
  ehDemonstracao: boolean,
  agora: Date,
): AvisoSituacao {
  if (!situacao.aberta) {
    return {
      estado: "fechada",
      titulo: "Fechado agora",
      detalhe: textoProximaAbertura(situacao.proxima_abertura, agora, situacao.fuso_horario),
    };
  }
  if (situacao.pausada) {
    return {
      estado: "pausada",
      titulo: "Pedidos pausados",
      detalhe: "A cozinha não está recebendo pedidos agora. Se precisar, chame o garçom.",
    };
  }
  const vinteEQuatro = abertaVinteEQuatroHoras(horarios);
  return {
    estado: "aberta",
    titulo: "Aberto agora",
    detalhe:
      vinteEQuatro && ehDemonstracao
        ? "Horário de demonstração: aberto 24 horas"
        : vinteEQuatro
          ? "Aberto 24 horas"
          : null,
  };
}
