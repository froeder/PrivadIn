import type { TabType } from "../types";

/** Cores descritas em DESIGN.md, seção 3.1. Nenhuma tela nova escreve hex direto. */
export interface Cores {
  louca: string;
  bancada: string;
  rejunte: string;
  tinta: string;
  /** `tinta` com o botão pressionado */
  tintaToque: string;
  tinta2: string;
  livre: string;
  ocupado: string;
  latao: string;
  lataoTexto: string;
  verdeAgua: string;
  azulPiscina: string;
  rosa: string;
  caramelo: string;
  lilas: string;
  telha: string;
  azulCorporativo: string;
  /** Aba sólida sob o trinco */
  bordaTrinco: string;
  /** Fundo do seletor sobre a parede */
  trilho: string;
  /** Fundo atrás de um painel aberto */
  veu: string;
}

export const LUZ_ACESA: Cores = {
  louca: "#F6F9F5",
  bancada: "#E6EEE8",
  rejunte: "#C3D2CA",
  tinta: "#12302A",
  tintaToque: "#081B17",
  tinta2: "#47615A",
  livre: "#167A51",
  ocupado: "#B93227",
  latao: "#E5A92B",
  lataoTexto: "#7A5200",
  verdeAgua: "#A0D7C4",
  azulPiscina: "#9FD2E9",
  rosa: "#EFB9BA",
  caramelo: "#E5C489",
  lilas: "#CFC0EC",
  telha: "#F8B999",
  azulCorporativo: "#B3CAF2",
  bordaTrinco: "#B4C6BD",
  trilho: "rgba(255, 255, 255, 0.38)",
  veu: "rgba(8, 27, 23, 0.6)",
};

export const LUZ_APAGADA: Cores = {
  louca: "#0E211D",
  bancada: "#17312B",
  rejunte: "#2E4D45",
  tinta: "#EAF3ED",
  tintaToque: "#C9DAD1",
  tinta2: "#9FBAB0",
  livre: "#55C492",
  ocupado: "#F2857A",
  latao: "#F0BC55",
  lataoTexto: "#F0BC55",
  verdeAgua: "#1F473B",
  azulPiscina: "#1F4453",
  rosa: "#563334",
  caramelo: "#4C3C1E",
  lilas: "#423855",
  telha: "#543627",
  azulCorporativo: "#303E59",
  bordaTrinco: "#07120F",
  trilho: "rgba(0, 0, 0, 0.28)",
  veu: "rgba(0, 0, 0, 0.65)",
};

/**
 * O trinco é de louça clara nos dois temas, então o pino, a placa e as janelas
 * não acompanham `Cores`. Só livre e ocupado clareiam um pouco no escuro.
 */
export const TRINCO = {
  placa: "#F6F9F5",
  pino: "#12302A",
  livre: { light: "#167A51", dark: "#198055" },
  almoco: { light: "#7A5200", dark: "#7A5200" },
  folga: { light: "#3D5787", dark: "#3D5787" },
  ocupado: { light: "#B93227", dark: "#C8443A" },
} as const;

/** Cada ambiente do app tem a cor da sua louça. A Administração não tem. */
export const PAREDE_POR_ABA: Record<TabType, keyof Cores> = {
  timer: "verdeAgua",
  ranking: "azulPiscina",
  groups: "azulPiscina",
  cuiter: "rosa",
  poopcoins: "caramelo",
  analytics: "lilas",
  profile: "telha",
  admin: "bancada",
};
