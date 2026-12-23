import type { PoopLog } from "../types";
import { parseLogDate } from "./analytics";
import { formatarQuando } from "./date";

/** Registros antigos podem não ter duração nem valor; estes são os mesmos padrões dos cálculos. */
const DURACAO_PADRAO = 600;
const PONTOS_PADRAO = 2000;

export function duracaoDe(log: PoopLog): number {
  return typeof log.durationSeconds === "number" && log.durationSeconds > 0
    ? log.durationSeconds
    : DURACAO_PADRAO;
}

export function ganhoDe(log: PoopLog, valorPorHora: number): number {
  return typeof log.earnedAmount === "number" && log.earnedAmount > 0
    ? log.earnedAmount
    : (duracaoDe(log) / 3600) * valorPorHora;
}

export function pontosDe(log: PoopLog): number {
  return typeof log.points === "number" ? log.points : PONTOS_PADRAO;
}

export function poopcoinsDe(log: PoopLog): number {
  return log.poopcoinsEarned ?? (log.poopcoinTransactionHash ? 1 : 0);
}

/** O registro sem data não pode aparecer como se fosse de agora. */
export function quandoFoi(log: PoopLog): string {
  return parseLogDate(log.createdAt) ? formatarQuando(log.createdAt) : "Sem data";
}

export function localDe(log: PoopLog) {
  const { latitude, longitude, accuracy } = log.location ?? {};
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (isNaN(latitude) || isNaN(longitude)) return null;
  const precisao = accuracy != null ? `, com margem de ${Math.round(accuracy)} m` : "";
  return { latitude, longitude, texto: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}${precisao}` };
}

export interface Mes {
  chave: string;
  nome: string;
  sessoes: number;
  ganho: number;
}

export const NOMES_DOS_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function chaveDoMes(log: PoopLog): string {
  const data = parseLogDate(log.createdAt);
  return data ? `${data.getFullYear()}-${data.getMonth()}` : "sem-data";
}

/** Totais de cada mês, contando também o que ainda não está na tela. */
export function totaisPorMes(logs: PoopLog[], valorPorHora: number): Map<string, Mes> {
  const anoAtual = new Date().getFullYear();
  const meses = new Map<string, Mes>();
  logs.forEach((log) => {
    const chave = chaveDoMes(log);
    let mes = meses.get(chave);
    if (!mes) {
      const data = parseLogDate(log.createdAt);
      const ano = data && data.getFullYear() !== anoAtual ? ` de ${data.getFullYear()}` : "";
      const nome = data ? `${NOMES_DOS_MESES[data.getMonth()]}${ano}` : "Sem data";
      mes = { chave, nome, sessoes: 0, ganho: 0 };
      meses.set(chave, mes);
    }
    mes.sessoes += 1;
    mes.ganho += ganhoDe(log, valorPorHora);
  });
  return meses;
}
