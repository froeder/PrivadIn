import React, { useMemo, useRef, useState } from "react";
import {
  Image,
  PanResponder,
  PixelRatio,
  Platform,
  StyleSheet,
  View,
  type ViewInstance,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { ZoomIn, ZoomOut } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import { formatNumber } from "../../utils/format";
import { Botao, BotaoIcone, MensagemErro, Texto } from "../ui";

const LADO = 256;
const LADO_FINAL_PX = 640;
const ZOOM_MAXIMO = 3;
const PASSO_ZOOM = 0.25;
const PASSO_MOVER = 16;

export interface FotoEscolhida {
  uri: string;
  width: number;
  height: number;
}

interface RecorteProps {
  foto: FotoEscolhida;
  ocupado: boolean;
  erro: string | null;
  /** Recebe uma função que gera a foto recortada, para o erro dela cair no mesmo lugar */
  onSalvar: (gerar: () => Promise<string>) => void;
  onCancelar: () => void;
}

interface Ponto {
  x: number;
  y: number;
}

/** O que sobra fora do círculo, em um traço só */
const FORA_DO_CIRCULO = `M0 0H${LADO}V${LADO}H0ZM${LADO / 2} 0A${LADO / 2} ${LADO / 2} 0 1 0 ${LADO / 2} ${LADO}A${LADO / 2} ${LADO / 2} 0 1 0 ${LADO / 2} 0Z`;

/** Arraste e zoom da foto do crachá. O que aparece no quadro é o que será salvo. */
export default function Recorte({ foto, ocupado, erro, onSalvar, onCancelar }: RecorteProps) {
  const { colors } = useTheme();
  const quadro = useRef<ViewInstance>(null);
  const [zoom, setZoom] = useState(1);
  const [posicao, setPosicao] = useState<Ponto>({ x: 0, y: 0 });

  // A foto cobre o quadro inteiro já no zoom 1
  const proporcao = foto.width > 0 && foto.height > 0 ? foto.width / foto.height : 1;
  const base = {
    largura: proporcao >= 1 ? LADO * proporcao : LADO,
    altura: proporcao >= 1 ? LADO : LADO / proporcao,
  };

  const prender = ({ x, y }: Ponto, comZoom: number): Ponto => {
    const folgaX = (base.largura * comZoom - LADO) / 2;
    const folgaY = (base.altura * comZoom - LADO) / 2;
    return {
      x: Math.min(folgaX, Math.max(-folgaX, x)),
      y: Math.min(folgaY, Math.max(-folgaY, y)),
    };
  };

  const mudarZoom = (passo: number) => {
    const novo = Math.min(ZOOM_MAXIMO, Math.max(1, zoom + passo));
    setPosicao(({ x, y }) => prender({ x: (x * novo) / zoom, y: (y * novo) / zoom }, novo));
    setZoom(novo);
  };

  const mover = (x: number, y: number) =>
    setPosicao((antes) => prender({ x: antes.x + x, y: antes.y + y }, zoom));

  // O gesto nasce uma vez só e lê daqui os valores do momento
  const agora = useRef({ posicao, zoom, prender, ocupado });
  agora.current = { posicao, zoom, prender, ocupado };
  const partida = useRef<Ponto>({ x: 0, y: 0 });
  const gesto = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !agora.current.ocupado,
        onMoveShouldSetPanResponder: () => !agora.current.ocupado,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          partida.current = agora.current.posicao;
        },
        onPanResponderMove: (_, { dx, dy }) => {
          const { x, y } = partida.current;
          setPosicao(agora.current.prender({ x: x + dx, y: y + dy }, agora.current.zoom));
        },
      }),
    []
  );

  const gerar = async (): Promise<string> => {
    try {
      // require tardio: builds antigos podem não ter o módulo nativo
      const { captureRef } = require("react-native-view-shot");
      // No Android a medida é em pixels; no iOS, em pontos
      const lado =
        Platform.OS === "android" ? LADO_FINAL_PX : Math.round(LADO_FINAL_PX / PixelRatio.get());
      return await captureRef(quadro.current, {
        format: "jpg",
        quality: 0.88,
        result: "tmpfile",
        width: lado,
        height: lado,
      });
    } catch (err) {
      console.warn("Recorte da foto:", err);
      // Sem ajuste, a foto inteira aparece igual ao recorte
      if (zoom === 1 && posicao.x === 0 && posicao.y === 0) return foto.uri;
      setZoom(1);
      setPosicao({ x: 0, y: 0 });
      throw new Error("Este aparelho não conseguiu recortar. Toque de novo para salvar a foto inteira.");
    }
  };

  const largura = base.largura * zoom;
  const altura = base.altura * zoom;

  return (
    <>
      <Texto>Arraste a foto para enquadrar.</Texto>
      <View
        {...gesto.panHandlers}
        accessible
        accessibilityLabel="Enquadramento da foto"
        accessibilityActions={[
          { name: "cima", label: "Mover para cima" },
          { name: "baixo", label: "Mover para baixo" },
          { name: "esquerda", label: "Mover para a esquerda" },
          { name: "direita", label: "Mover para a direita" },
        ]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === "cima") mover(0, -PASSO_MOVER);
          if (actionName === "baixo") mover(0, PASSO_MOVER);
          if (actionName === "esquerda") mover(-PASSO_MOVER, 0);
          if (actionName === "direita") mover(PASSO_MOVER, 0);
        }}
        style={estilos.moldura}
      >
        <View ref={quadro} collapsable={false} style={estilos.quadro}>
          <Image
            source={{ uri: foto.uri }}
            resizeMode="cover"
            style={{
              position: "absolute",
              width: largura,
              height: altura,
              left: (LADO - largura) / 2 + posicao.x,
              top: (LADO - altura) / 2 + posicao.y,
            }}
          />
        </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={LADO} height={LADO}>
            <Path d={FORA_DO_CIRCULO} fill={colors.louca} fillOpacity={0.78} fillRule="evenodd" />
          </Svg>
        </View>
      </View>

      <View style={estilos.zoom}>
        <BotaoIcone
          rotulo="Afastar"
          desabilitado={ocupado || zoom <= 1}
          onPress={() => mudarZoom(-PASSO_ZOOM)}
        >
          <ZoomOut size={24} color={colors.tinta} strokeWidth={2.25} />
        </BotaoIcone>
        <Texto forte tabular style={estilos.valor} accessibilityLiveRegion="polite">
          {`${formatNumber(zoom * 100)}%`}
        </Texto>
        <BotaoIcone
          rotulo="Aproximar"
          desabilitado={ocupado || zoom >= ZOOM_MAXIMO}
          onPress={() => mudarZoom(PASSO_ZOOM)}
        >
          <ZoomIn size={24} color={colors.tinta} strokeWidth={2.25} />
        </BotaoIcone>
      </View>

      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao ocupado={ocupado} onPress={() => onSalvar(gerar)}>
        {ocupado ? "Salvando foto" : "Salvar foto"}
      </Botao>
      <Botao tipo="contorno" desabilitado={ocupado} onPress={onCancelar}>
        Cancelar
      </Botao>
    </>
  );
}

const estilos = StyleSheet.create({
  moldura: { width: LADO, height: LADO, alignSelf: "center" },
  quadro: { width: LADO, height: LADO, overflow: "hidden" },
  zoom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: ESPACO.p8,
  },
  valor: { minWidth: 52, textAlign: "center" },
});
