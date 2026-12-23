import React, { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";
import { useReduzirMovimento } from "../../hooks/useReduzirMovimento";
import { FONTE, TRINCO } from "../../theme";

export type EstadoTrinco = "livre" | "almoco" | "folga" | "ocupado";

export const PALAVRA_TRINCO: Record<EstadoTrinco, string> = {
  livre: "Livre",
  almoco: "Almoço",
  folga: "Folga",
  ocupado: "Ocupado",
};

export const DURACAO_PINO_MS = 220;

const LADO = 260;
const ALTURA = 268;
const CENTRO = 130;
const RAIO_PLACA = 120;
const RAIO_ANEL = 125;

/** Altura ocupada por um trinco desta largura */
export const alturaTrinco = (tamanho: number) => (tamanho * ALTURA) / LADO;

function ponto(raio: number, graus: number): string {
  const rad = ((graus - 90) * Math.PI) / 180;
  return `${(CENTRO + raio * Math.cos(rad)).toFixed(2)} ${(CENTRO + raio * Math.sin(rad)).toFixed(2)}`;
}

const JANELA =
  `M${ponto(104, -64)}A104 104 0 0 1 ${ponto(104, 64)}` +
  `L${ponto(56, 64)}A56 56 0 0 0 ${ponto(56, -64)}z`;
const LINHA_DO_TEXTO = `M${ponto(72, -80)}A72 72 0 0 1 ${ponto(72, 80)}`;

function anel(fracao: number): string {
  // Um arco de 360° começa e termina no mesmo ponto e some
  const f = Math.min(0.9999, Math.max(0.0001, fracao));
  return `M${ponto(RAIO_ANEL, 0)}A${RAIO_ANEL} ${RAIO_ANEL} 0 ${f > 0.5 ? 1 : 0} 1 ${ponto(RAIO_ANEL, 360 * f)}`;
}

interface TrincoProps {
  estado: EstadoTrinco;
  tamanho?: number;
  /** De 0 a 1: quanto falta do cooldown. Só aparece em "ocupado". */
  restante?: number;
  onPress?: () => void;
  rotulo?: string;
  /** Palavra da janela em outro idioma */
  palavra?: string;
}

export default function Trinco({
  estado,
  tamanho = 248,
  restante = 1,
  onPress,
  rotulo,
  palavra = PALAVRA_TRINCO[estado],
}: TrincoProps) {
  const { colors, resolvedTheme } = useTheme();
  const reduzir = useReduzirMovimento();
  const ocupado = estado === "ocupado";
  const giro = useRef(new Animated.Value(ocupado ? 1 : 0)).current;
  const escala = tamanho / LADO;
  const cor = TRINCO[estado][resolvedTheme];

  useEffect(() => {
    const animacao = Animated.timing(giro, {
      toValue: ocupado ? 1 : 0,
      duration: reduzir ? 0 : DURACAO_PINO_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animacao.start();
    return () => animacao.stop();
  }, [ocupado, reduzir, giro]);

  const pecas = (pressionado: boolean) => (
    <>
      <Svg width={tamanho} height={alturaTrinco(tamanho)} viewBox={`0 0 ${LADO} ${ALTURA}`}>
        {ocupado ? (
          <Path d={anel(restante)} fill="none" stroke={cor} strokeWidth={10} />
        ) : (
          <Circle cx={CENTRO} cy={CENTRO + 8} r={RAIO_PLACA} fill={colors.bordaTrinco} />
        )}
      </Svg>
      <View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateY: pressionado ? 5 * escala : 0 }] },
        ]}
      >
        <Svg width={tamanho} height={alturaTrinco(tamanho)} viewBox={`0 0 ${LADO} ${ALTURA}`}>
          <Defs>
            <Path id="arcoTrinco" d={LINHA_DO_TEXTO} />
          </Defs>
          <Circle cx={CENTRO} cy={CENTRO} r={RAIO_PLACA} fill={TRINCO.placa} />
          <Path d={JANELA} fill={cor} />
          <SvgText
            fontFamily={FONTE.gabarito800}
            fontSize={30}
            letterSpacing={0.5}
            fill={TRINCO.placa}
            textAnchor="middle"
          >
            <TextPath href="#arcoTrinco" startOffset="50%">
              {palavra}
            </TextPath>
          </SvgText>
        </Svg>
        <Animated.View
          style={[
            estilos.pino,
            {
              left: (CENTRO - 19) * escala,
              top: (CENTRO + 18 - 52) * escala,
              width: 38 * escala,
              height: 104 * escala,
              borderRadius: 19 * escala,
              transform: [
                { rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] }) },
              ],
            },
          ]}
        >
          <View
            style={{
              marginTop: 12 * escala,
              width: 6 * escala,
              height: 22 * escala,
              borderRadius: 3 * escala,
              backgroundColor: TRINCO.placa,
            }}
          />
        </Animated.View>
      </View>
    </>
  );

  const medidas = { width: tamanho, height: alturaTrinco(tamanho) };
  if (!onPress) {
    return (
      <View
        style={medidas}
        accessible={Boolean(rotulo)}
        accessibilityRole={rotulo ? "image" : undefined}
        accessibilityLabel={rotulo}
      >
        {pecas(false)}
      </View>
    );
  }
  return (
    <Pressable
      style={[medidas, estilos.redondo]}
      onPress={onPress}
      disabled={ocupado}
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? PALAVRA_TRINCO[estado]}
      accessibilityState={{ disabled: ocupado }}
    >
      {({ pressed }) => pecas(pressed)}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  redondo: { borderRadius: 999 },
  pino: { position: "absolute", alignItems: "center", backgroundColor: TRINCO.pino },
});
