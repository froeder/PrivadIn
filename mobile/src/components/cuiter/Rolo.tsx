import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { LINHA, RAIO } from "../../theme";
import { useLarguraPapel } from "./papel";

/** Suporte e rolo. O feed sai daqui e, ao rolar, volta a enrolar por baixo dele. */
export default function Rolo() {
  const { colors } = useTheme();
  const largura = useLarguraPapel();
  return (
    <View style={estilos.area} importantForAccessibility="no-hide-descendants" aria-hidden>
      <View style={[estilos.barra, { width: largura + 28, backgroundColor: colors.tinta }]} />
      <View
        style={[
          estilos.rolo,
          {
            width: largura,
            backgroundColor: colors.louca,
            borderBottomColor: colors.rejunte,
          },
        ]}
      />
    </View>
  );
}

const ALTURA = 32;

const estilos = StyleSheet.create({
  area: { height: ALTURA, alignItems: "center" },
  barra: { position: "absolute", top: 10, height: 14, borderRadius: 7 },
  rolo: {
    height: ALTURA,
    borderTopLeftRadius: RAIO.placa,
    borderTopRightRadius: RAIO.placa,
    borderBottomWidth: LINHA,
  },
});
