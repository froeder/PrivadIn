import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, RAIO, TRINCO } from "../../theme";
import Texto from "./Texto";

const LARGURA = 40;
const ALTURA = 26;
const FURO = 7;

interface PlaquinhaProps {
  /** Só a marca e os furos na parede, onde a placa ainda vai entrar */
  vazia?: boolean;
  /** Gravação: o número da edição vencida */
  texto?: string;
}

/** Plaquinha de latão parafusada: conquista ou edição vencida. */
export default function Plaquinha({ vazia, texto }: PlaquinhaProps) {
  const { colors } = useTheme();

  if (texto) {
    const parafuso = <View style={estilos.parafuso} />;
    return (
      <View style={[estilos.gravada, { backgroundColor: colors.latao }]}>
        {parafuso}
        <Texto cor={TRINCO.pino} estilo="nome" maxFontSizeMultiplier={1.15} style={estilos.texto}>
          {texto}
        </Texto>
        {parafuso}
      </View>
    );
  }

  return (
    <Svg width={LARGURA} height={ALTURA} viewBox={`0 0 ${LARGURA} ${ALTURA}`}>
      {vazia ? null : <Rect width={LARGURA} height={ALTURA} rx={2} fill={colors.latao} />}
      {[FURO, LARGURA - FURO].map((x) => (
        <Circle
          key={x}
          cx={x}
          cy={ALTURA / 2}
          r={vazia ? 2 : 2.6}
          fill={vazia ? colors.tinta2 : TRINCO.pino}
        />
      ))}
      {vazia ? (
        <Rect
          x={0.75}
          y={0.75}
          width={LARGURA - 1.5}
          height={ALTURA - 1.5}
          rx={2}
          fill="none"
          stroke={colors.rejunte}
          strokeWidth={1.5}
        />
      ) : null}
    </Svg>
  );
}

const estilos = StyleSheet.create({
  gravada: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p8,
    height: 36,
    paddingHorizontal: ESPACO.p8,
    borderRadius: RAIO.papel,
  },
  parafuso: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: TRINCO.pino },
  texto: { fontSize: 16, lineHeight: 20 },
});
