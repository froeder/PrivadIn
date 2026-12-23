export const SENHA_MINIMA = 6;
export const APELIDO_MINIMO = 3;
export const APELIDO_MAXIMO = 30;

export const emailValido = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export type CampoDaTroca = "atual" | "nova" | "repetida";
export type MotivoDaTroca = "vazia" | "curta" | "igual" | "diferente";

/** Primeiro problema de uma troca de senha, ou `null` quando dá para enviar. */
export function conferirTroca({
  atual,
  nova,
  repetida,
}: Record<CampoDaTroca, string>): { campo: CampoDaTroca; motivo: MotivoDaTroca } | null {
  if (!atual) return { campo: "atual", motivo: "vazia" };
  if (nova.length < SENHA_MINIMA) return { campo: "nova", motivo: "curta" };
  if (nova === atual) return { campo: "nova", motivo: "igual" };
  if (nova !== repetida) return { campo: "repetida", motivo: "diferente" };
  return null;
}
