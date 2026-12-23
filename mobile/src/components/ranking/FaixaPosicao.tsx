import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import type { Situacao } from "../../utils/placar";
import { Texto } from "../ui";

interface FaixaPosicaoProps {
  situacao: Situacao;
  onPress: () => void;
}

/** Sua posição e a distância até a pessoa mais próxima. */
export default function FaixaPosicao({ situacao, onPress }: FaixaPosicaoProps) {
  const { colors } = useTheme();
  const { posicao, titulo, apoio, pontos } = situacao;
  const valor = pontos.toLocaleString("pt-BR");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[posicao ? `Você está em ${posicao}º lugar` : "", titulo, apoio, `${valor} pontos`]
        .filter(Boolean)
        .join(", ")}
      style={({ pressed }) => ({ backgroundColor: pressed ? colors.tintaToque : colors.tinta })}
    >
      <View style={estilos.faixa}>
        <Texto estilo="numero" cor={colors.louca}>
          {posicao ? `${posicao}º` : "–"}
        </Texto>
        <View style={estilos.meio}>
          <Texto estilo="nome" cor={colors.louca} numberOfLines={2}>
            {titulo}
          </Texto>
          <Texto cor={colors.louca} numberOfLines={2}>
            {apoio}
          </Texto>
        </View>
        <Texto estilo="nome" cor={colors.louca} tabular>
          {valor}
        </Texto>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  faixa: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p12,
  },
  meio: { flex: 1 },
});
