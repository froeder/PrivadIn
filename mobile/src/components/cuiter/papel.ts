import { useWindowDimensions } from "react-native";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";

/** O papel é mais estreito que a tela: a parede aparece dos dois lados. */
export function useLarguraPapel(): number {
  const { width } = useWindowDimensions();
  return Math.min(width, LARGURA_MAXIMA_FOLHA) - ESPACO.p20 * 2;
}

/** Margem interna do papel */
export const MARGEM_PAPEL = ESPACO.p16;
