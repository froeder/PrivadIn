import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";

/** Linhas vazias no lugar da lista, sem brilho animado. */
export default function Carregando({ linhas = 3 }: { linhas?: number }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel="Carregando" accessibilityState={{ busy: true }}>
      {Array.from({ length: linhas }, (_, i) => (
        <View key={i} style={[estilos.linha, { borderBottomColor: colors.rejunte }]}>
          <View style={[estilos.barra, { backgroundColor: colors.bancada, width: `${58 - i * 9}%` }]} />
          <View style={[estilos.barra, { backgroundColor: colors.bancada, width: 56 }]} />
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 62,
    paddingHorizontal: ESPACO.p20,
    borderBottomWidth: LINHA,
  },
  barra: { height: 16 },
});
