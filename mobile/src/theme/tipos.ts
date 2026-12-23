import type { TextStyle } from "react-native";

/** Cada peso é uma família própria: no Android, fontWeight não escolhe o arquivo. */
export const FONTE = {
  gabarito600: "Gabarito_600SemiBold",
  gabarito800: "Gabarito_800ExtraBold",
  barlow500: "Barlow_500Medium",
  barlow700: "Barlow_700Bold",
} as const;

export type EstiloTexto =
  | "placar"
  | "numero"
  | "titulo"
  | "secao"
  | "nome"
  | "fala"
  | "texto"
  | "apoio"
  | "aba";

export const TIPOS: Record<EstiloTexto, TextStyle> = {
  placar: { fontFamily: FONTE.gabarito800, fontSize: 56, lineHeight: 60, letterSpacing: -1 },
  numero: { fontFamily: FONTE.gabarito800, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  titulo: { fontFamily: FONTE.gabarito800, fontSize: 28, lineHeight: 32, letterSpacing: -0.3 },
  secao: { fontFamily: FONTE.gabarito800, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  nome: { fontFamily: FONTE.gabarito600, fontSize: 18, lineHeight: 24 },
  // O que as pessoas escrevem no Cuiter
  fala: { fontFamily: FONTE.barlow500, fontSize: 20, lineHeight: 26 },
  texto: { fontFamily: FONTE.barlow500, fontSize: 16, lineHeight: 24 },
  apoio: { fontFamily: FONTE.barlow500, fontSize: 14, lineHeight: 20 },
  aba: { fontFamily: FONTE.barlow500, fontSize: 12.5, lineHeight: 16 },
};

/** Quanto cada estilo pode crescer com a fonte do sistema antes de quebrar o layout. */
export const ESCALA_MAXIMA: Record<EstiloTexto, number> = {
  placar: 1.15,
  numero: 1.15,
  titulo: 1.15,
  secao: 1.3,
  nome: 1.3,
  fala: 1.3,
  texto: 1.3,
  apoio: 1.3,
  aba: 1.15,
};
