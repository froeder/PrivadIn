import React, { useMemo } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useReduzirMovimento } from "../../hooks/useReduzirMovimento";
import { useTheme } from "../../hooks/useTheme";
import { LINHA, RAIO } from "../../theme";
import { Picote } from "../ui";
import { useLarguraPapel } from "./papel";

const DIAMETRO = 56;
const TUBO = 22;
const FOLGA = 4;

/** O papel sai por trás do rolo, na altura do suporte. */
export const EIXO_ROLO = DIAMETRO / 2;

/** Papel que cabe na metade visível do rolo, e as linhas de destacar nela */
const MEIA_VOLTA = Math.PI * EIXO_ROLO;
const LINHAS = 2;

/** Num cilindro visto de frente, a linha corre no meio e quase para nas bordas. */
const PASSOS = Array.from({ length: 13 }, (_, i) => i / 12);
const ARCO = PASSOS.map((p) => p * MEIA_VOLTA);
const ALTURAS = PASSOS.map((p) => EIXO_ROLO * (1 - Math.cos(p * Math.PI)));

interface RoloProps {
  /** Quanto o feed rolou, em pontos */
  rolagem: Animated.Value;
  /** De 0 (rolo cheio) a 1 (só o tubo) */
  gasto: Animated.Value;
}

/**
 * Suporte e rolo no topo do feed, com o papel pendurado por trás. Rolar gira o
 * rolo, que afina conforme os posts acabam.
 */
export default function Rolo({ rolagem, gasto }: RoloProps) {
  const { colors } = useTheme();
  const largura = useLarguraPapel();
  const reduzir = useReduzirMovimento();

  const linhas = useMemo(
    () =>
      Array.from({ length: LINHAS }, (_, i) =>
        Animated.modulo(
          Animated.add(rolagem, ((i + 0.5) * MEIA_VOLTA) / LINHAS),
          MEIA_VOLTA
        ).interpolate({ inputRange: ARCO, outputRange: ALTURAS })
      ),
    [rolagem]
  );

  return (
    <View style={estilos.area} importantForAccessibility="no-hide-descendants" aria-hidden>
      <View style={estilos.eixo}>
        <View style={[estilos.barra, { width: largura + 28, backgroundColor: colors.tinta }]} />
        <View
          style={[
            estilos.tubo,
            { width: largura, backgroundColor: colors.caramelo, borderColor: colors.lataoTexto },
          ]}
        />
        <Animated.View
          style={[
            estilos.papel,
            {
              width: largura,
              backgroundColor: colors.louca,
              borderColor: colors.rejunte,
              opacity: gasto.interpolate({ inputRange: [0, 0.98, 1], outputRange: [1, 1, 0] }),
              transform: [
                {
                  scaleY: gasto.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, TUBO / DIAMETRO],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[estilos.faixa, { top: 0, height: 6, backgroundColor: colors.bancada }]} />
          <View style={[estilos.faixa, { bottom: 0, height: 17, backgroundColor: colors.bancada }]} />
          <View style={[estilos.faixa, { bottom: 0, height: 7, backgroundColor: colors.rejunte }]} />
          {linhas.map((translateY, i) => (
            <Animated.View
              key={i}
              style={[
                estilos.linha,
                reduzir ? { top: ALTURAS[3 + i * 6] } : { transform: [{ translateY }] },
              ]}
            >
              <Picote cor={colors.rosa} espessura={2.5} />
            </Animated.View>
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  // Só a metade de cima ocupa espaço; a de baixo cobre o começo do papel
  area: { height: FOLGA + EIXO_ROLO, zIndex: 1, pointerEvents: "none" },
  eixo: {
    position: "absolute",
    top: FOLGA,
    left: 0,
    right: 0,
    height: DIAMETRO,
    alignItems: "center",
    justifyContent: "center",
  },
  barra: { position: "absolute", height: 14, borderRadius: 7 },
  tubo: { position: "absolute", height: TUBO, borderWidth: LINHA, borderRadius: RAIO.papel },
  papel: {
    position: "absolute",
    height: DIAMETRO,
    borderWidth: LINHA,
    borderRadius: RAIO.placa,
    overflow: "hidden",
  },
  // Luz de cima, em faixas lisas
  faixa: { position: "absolute", left: 0, right: 0 },
  linha: { position: "absolute", left: 0, right: 0, top: 0 },
});
