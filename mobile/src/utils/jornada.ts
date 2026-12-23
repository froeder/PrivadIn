import type { WorkSchedule } from "../types";
import { DEFAULT_WORK_SCHEDULE, minutesOfDay } from "./workSchedule";

export type Horarios = Required<Omit<WorkSchedule, "timezone">>;

const DIAS_UTEIS_NO_MES = 22;

export const FUSOS = [
  { valor: "America/Sao_Paulo", nome: "Brasília, UTC−3" },
  { valor: "America/Belem", nome: "Belém, UTC−3" },
  { valor: "America/Manaus", nome: "Manaus, UTC−4" },
  { valor: "America/Cuiaba", nome: "Cuiabá, UTC−4" },
  { valor: "America/Noronha", nome: "Noronha, UTC−2" },
  { valor: "UTC", nome: "UTC" },
];

export function horariosDe(jornada?: WorkSchedule): Horarios {
  const { timezone: _, ...padrao } = DEFAULT_WORK_SCHEDULE;
  return {
    horarioInicioExpediente: jornada?.horarioInicioExpediente || padrao.horarioInicioExpediente,
    horarioFimExpediente: jornada?.horarioFimExpediente || padrao.horarioFimExpediente,
    horarioInicioAlmoco: jornada?.horarioInicioAlmoco || padrao.horarioInicioAlmoco,
    horarioFimAlmoco: jornada?.horarioFimAlmoco || padrao.horarioFimAlmoco,
  };
}

/** Minutos de trabalho por dia, já sem o almoço. */
export function minutosPorDia(horarios: Horarios): number {
  const expediente =
    minutesOfDay(horarios.horarioFimExpediente) - minutesOfDay(horarios.horarioInicioExpediente);
  const almoco =
    minutesOfDay(horarios.horarioFimAlmoco) - minutesOfDay(horarios.horarioInicioAlmoco);
  return expediente - Math.max(0, almoco);
}

/** Base da conversão entre salário e valor da hora. */
export function horasPorMes(horarios: Horarios): number {
  return Math.round(Math.max(1, minutosPorDia(horarios) / 60) * DIAS_UTEIS_NO_MES) || 176;
}

export function horaValida(hora: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
}

/** Põe os dois-pontos enquanto a pessoa digita: "0930" vira "09:30". */
export function escreverHora(texto: string): string {
  const digitos = texto.replace(/^(\d):/, "0$1").replace(/\D/g, "").slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}:${digitos.slice(2)}` : digitos;
}

/** Aceita "3000", "3.000,50" e "3000.50". */
export function lerReais(texto: string): number {
  const limpo = texto.replace(/[^\d.,]/g, "").trim();
  if (!limpo) return NaN;

  if (limpo.includes(".") && limpo.includes(",")) {
    return limpo.lastIndexOf(",") > limpo.lastIndexOf(".")
      ? parseFloat(limpo.replace(/\./g, "").replace(",", "."))
      : parseFloat(limpo.replace(/,/g, ""));
  }
  if (limpo.includes(",")) return parseFloat(limpo.replace(",", "."));

  const partes = limpo.split(".");
  if (partes.length === 2 && partes[1].length === 3 && parseFloat(partes[0]) >= 1) {
    return parseFloat(limpo.replace(/\./g, ""));
  }
  return parseFloat(limpo);
}
