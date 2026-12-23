import type { AppUser } from "../types";
import { formatarDias } from "./format";

export type ModoRanking = "weekly" | "overall";

export interface Colocado {
  pessoa: AppUser;
  posicao: number;
}

export interface Placar {
  colocados: Colocado[];
  /** Quem está com zero não ocupa posição nem porta no pódio */
  semPontos: AppUser[];
}

export function pontosDe(pessoa: AppUser, modo: ModoRanking): number {
  return (modo === "weekly" ? pessoa.weeklyPoints : pessoa.totalPoints) || 0;
}

export function nomeDe(pessoa: AppUser): string {
  return pessoa.nickname?.trim() || pessoa.name || "Cagador anônimo";
}

/** Apelido com "_" quebra linha depois dele, e não no meio da palavra. */
export function nomeQuebravel(nome: string): string {
  return nome.replace(/_/g, "_\u200B");
}

/** "13 dias, 16 sem", sem separar número e unidade. Vazio para quem não tem sequência. */
export function resumoSequencia(pessoa: AppUser): string {
  const dias = pessoa.currentDailyStreak || 0;
  const semanas = pessoa.currentWeeklyStreak || 0;
  return [dias > 0 ? formatarDias(dias) : "", semanas > 0 ? `${semanas} sem` : ""]
    .filter(Boolean)
    .map((parte) => parte.replace(" ", "\u00A0"))
    .join(", ");
}

/** Mesmo critério do serviço: pontos e, no empate, dias seguidos. */
export function ordenar(pessoas: AppUser[], modo: ModoRanking): AppUser[] {
  return [...pessoas].sort(
    (a, b) =>
      pontosDe(b, modo) - pontosDe(a, modo) ||
      (b.currentDailyStreak ?? 0) - (a.currentDailyStreak ?? 0)
  );
}

/** Recebe a lista já ordenada pelo serviço e não muda a ordem. */
export function montarPlacar(ordenados: AppUser[], modo: ModoRanking): Placar {
  const comPontos = ordenados.filter((pessoa) => pontosDe(pessoa, modo) > 0);
  return {
    colocados: comPontos.map((pessoa, i) => ({ pessoa, posicao: i + 1 })),
    semPontos: ordenados.filter((pessoa) => pontosDe(pessoa, modo) <= 0),
  };
}

export interface Situacao {
  posicao: number | null;
  titulo: string;
  apoio: string;
  pontos: number;
}

const contar = (pontos: number) =>
  `${pontos.toLocaleString("pt-BR")} ${pontos === 1 ? "ponto" : "pontos"}`;

/** O que a pessoa precisa saber da própria posição: quanto falta ou quanto sobra. */
export function situacaoDe(
  { colocados, semPontos }: Placar,
  uid: string | undefined,
  modo: ModoRanking,
  pontosPorRegistro: number
): Situacao | null {
  if (!uid) return null;

  if (semPontos.some((pessoa) => pessoa.uid === uid)) {
    // Conta os empates contra a pessoa: a posição prometida é a pior possível
    const naFrente = colocados.filter((c) => pontosDe(c.pessoa, modo) >= pontosPorRegistro).length;
    return {
      posicao: null,
      titulo: "Você ainda não pontuou",
      apoio: `Um registro já vale o ${naFrente + 1}º lugar`,
      pontos: 0,
    };
  }

  const indice = colocados.findIndex((c) => c.pessoa.uid === uid);
  if (indice < 0) return null;
  const pontos = pontosDe(colocados[indice].pessoa, modo);
  const base = { posicao: indice + 1, pontos };

  const rival = colocados[indice === 0 ? 1 : indice - 1]?.pessoa;
  if (!rival) {
    return { ...base, titulo: "Você está na frente", apoio: "Ninguém mais pontuou" };
  }
  const diferenca = Math.abs(pontosDe(rival, modo) - pontos);
  if (diferenca === 0) {
    return {
      ...base,
      titulo: `Empate com ${nomeDe(rival)}`,
      apoio: "Um registro a mais desempata",
    };
  }
  return indice === 0
    ? { ...base, titulo: "Você está na frente", apoio: `${contar(diferenca)} acima de ${nomeDe(rival)}` }
    : { ...base, titulo: `${diferenca === 1 ? "Falta" : "Faltam"} ${contar(diferenca)}`, apoio: `para alcançar ${nomeDe(rival)}` };
}

/** A rodada fecha no domingo à noite. */
export function prazoDaRodada(agora = new Date()): string {
  const dia = agora.getDay();
  const quando = dia === 0 ? "hoje" : dia === 6 ? "amanhã" : "domingo";
  return `Fecha ${quando}, 23h59`;
}
