import type { Cores } from "../theme";

export interface Louca {
  /** Valor gravado em `themeColor`, o mesmo desde a primeira versão do app */
  valor: string;
  cor: keyof Cores;
  nome: string;
}

export const LOUCAS: Louca[] = [
  { valor: "#f97316", cor: "telha", nome: "Telha" },
  { valor: "#eab308", cor: "caramelo", nome: "Caramelo" },
  { valor: "#10b981", cor: "verdeAgua", nome: "Verde-água" },
  { valor: "#06b6d4", cor: "azulPiscina", nome: "Azul-piscina" },
  { valor: "#3b82f6", cor: "azulCorporativo", nome: "Azul-corporativo" },
  { valor: "#a855f7", cor: "lilas", nome: "Lilás" },
  { valor: "#ec4899", cor: "rosa", nome: "Rosa" },
];

/** Quem nunca escolheu fica com a telha, a louça do Perfil. */
export function loucaDe(themeColor?: string | null): Louca {
  return LOUCAS.find(({ valor }) => valor === themeColor?.trim().toLowerCase()) ?? LOUCAS[0];
}
