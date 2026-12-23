import { useRef, useState } from "react";
import { Animated, Easing, type ListViewToken } from "react-native";
import { useReduzirMovimento } from "../../hooks/useReduzirMovimento";

/** Até onde a lista ainda conta como parada no topo */
const TOPO = 8;

/**
 * Liga a lista ao rolo. O quanto ele afina vem da posição do último post visível, e
 * não da altura do conteúdo, que a FlatList só conhece depois de montar cada item.
 */
export function useRolo(total: number) {
  const reduzir = useReduzirMovimento();
  const rolagem = useRef(new Animated.Value(0)).current;
  const gasto = useRef(new Animated.Value(0)).current;
  /** Falso quando todos os posts cabem na tela: aí o rolo fica cheio */
  const [acaba, setAcaba] = useState(false);
  // A FlatList não aceita trocar esta função, então ela lê os valores daqui
  const atual = useRef({ total, reduzir });
  atual.current = { total, reduzir };
  const posicao = useRef(0);
  const ultimoNoTopo = useRef(0);

  const aoVer = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const ultimo = viewableItems[viewableItems.length - 1]?.index;
    // Vazio também acontece quando um post maior que a tela está no meio dela
    if (ultimo == null) return;
    if (posicao.current < TOPO) ultimoNoTopo.current = ultimo;
    const restantes = atual.current.total - 1 - ultimoNoTopo.current;
    setAcaba(restantes > 0);
    const parte = restantes > 0 ? (ultimo - ultimoNoTopo.current) / restantes : 0;
    Animated.timing(gasto, {
      toValue: Math.min(1, Math.max(0, parte)),
      duration: atual.current.reduzir ? 0 : 280,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }).current;

  const aoRolar = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: rolagem } } }], {
      useNativeDriver: true,
      listener: (e: { nativeEvent: { contentOffset: { y: number } } }) => {
        posicao.current = e.nativeEvent.contentOffset.y;
      },
    })
  ).current;

  return { rolagem, gasto, acaba, aoVer, aoRolar };
}

export const VISIVEL = { itemVisiblePercentThreshold: 60 };
