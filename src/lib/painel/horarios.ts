// Editor de horários do painel (HOR-01, HOR-02, PAIN-12). A validação final é do banco
// (gatilho validar_horario); esta só dá a mensagem antes de enviar.
import { textoDaHora } from "@/lib/horario";

export type Intervalo = { abre: string; fecha: string };
/** Intervalos de cada dia da semana, de 0 (domingo) a 6 (sábado). */
export type Semana = Intervalo[][];

/** Ordem de exibição: a semana começa na segunda. */
export const DIAS_DA_SEMANA: { dia: number; nome: string }[] = [
  { dia: 1, nome: "Segunda" },
  { dia: 2, nome: "Terça" },
  { dia: 3, nome: "Quarta" },
  { dia: 4, nome: "Quinta" },
  { dia: 5, nome: "Sexta" },
  { dia: 6, nome: "Sábado" },
  { dia: 0, nome: "Domingo" },
];

export const DIA_INTEIRO: Intervalo = { abre: "00:00", fecha: "24:00" };
const SEMANA = 7 * 1440;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function semanaVazia(): Semana {
  return Array.from({ length: 7 }, () => []);
}

/** Linhas do banco ("18:00:00") para o editor. */
export function semanaDasLinhas(linhas: { dia_semana: number; abre: string; fecha: string }[]): Semana {
  const semana = semanaVazia();
  for (const linha of [...linhas].sort((a, b) => a.abre.localeCompare(b.abre))) {
    semana[linha.dia_semana]?.push({ abre: linha.abre.slice(0, 5), fecha: linha.fecha.slice(0, 5) });
  }
  return semana;
}

export function ehDiaInteiro(intervalos: Intervalo[]): boolean {
  return intervalos.length === 1 && intervalos[0].abre === "00:00" && intervalos[0].fecha === "24:00";
}

function minutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** Faixa de minutos da semana; quem passa da meia-noite termina no dia seguinte (HOR-02). */
function faixa(dia: number, intervalo: Intervalo): [number, number] {
  const inicio = dia * 1440 + minutos(intervalo.abre);
  const fim = minutos(intervalo.fecha);
  return [inicio, dia * 1440 + (fim > minutos(intervalo.abre) ? fim : fim + 1440)];
}

function seSobrepoem(a: [number, number], b: [number, number]): boolean {
  return [-SEMANA, 0, SEMANA].some((desvio) => a[0] < b[1] + desvio && b[0] + desvio < a[1]);
}

function texto(intervalo: Intervalo): string {
  if (intervalo.abre === "00:00" && intervalo.fecha === "24:00") return "(dia inteiro)";
  const [ha, ma] = intervalo.abre.split(":").map(Number);
  const [hf, mf] = intervalo.fecha.split(":").map(Number);
  return `${textoDaHora(ha, ma)}–${textoDaHora(hf === 24 ? 0 : hf, mf)}`;
}

const NOME_DO_DIA = Object.fromEntries(DIAS_DA_SEMANA.map((d) => [d.dia, d.nome]));

/** Primeiro problema da semana, em linguagem simples, ou null se pode salvar. */
export function problemaDosHorarios(semana: Semana): string | null {
  const todos: { dia: number; intervalo: Intervalo }[] = [];
  for (let dia = 0; dia < 7; dia++) {
    for (const intervalo of semana[dia]) {
      const diaInteiro = intervalo.abre === "00:00" && intervalo.fecha === "24:00";
      if (!diaInteiro && (!HORA.test(intervalo.abre) || !HORA.test(intervalo.fecha))) {
        return `${NOME_DO_DIA[dia]}: preencha a hora de abrir e a de fechar.`;
      }
      if (intervalo.abre === intervalo.fecha) {
        return `${NOME_DO_DIA[dia]}: a hora de abrir e a de fechar não podem ser iguais.`;
      }
      todos.push({ dia, intervalo });
    }
  }
  // Mensagem na ordem da tela (segunda primeiro): "Sábado 18h–2h e domingo…".
  todos.sort((a, b) => (a.dia || 7) - (b.dia || 7));
  for (let i = 0; i < todos.length; i++) {
    for (let j = i + 1; j < todos.length; j++) {
      const a = todos[i];
      const b = todos[j];
      if (seSobrepoem(faixa(a.dia, a.intervalo), faixa(b.dia, b.intervalo))) {
        return a.dia === b.dia
          ? `${NOME_DO_DIA[a.dia]}: os horários ${texto(a.intervalo)} e ${texto(b.intervalo)} se sobrepõem.`
          : `${NOME_DO_DIA[a.dia]} ${texto(a.intervalo)} e ${NOME_DO_DIA[b.dia].toLowerCase()} ${texto(b.intervalo)} se sobrepõem: o horário que passa da meia-noite continua no dia seguinte.`;
      }
    }
  }
  return null;
}

/** Formato que a função definir_horarios recebe. */
export function linhasDaSemana(semana: Semana): { dia_semana: number; abre: string; fecha: string }[] {
  return semana.flatMap((intervalos, dia) => intervalos.map((i) => ({ dia_semana: dia, abre: i.abre, fecha: i.fecha })));
}
