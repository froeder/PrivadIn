import React from "react";
import { StyleSheet, View } from "react-native";
import { ESPACO } from "../../theme";
import Texto from "./Texto";

interface SecaoProps {
  titulo: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}

export default function Secao({ titulo, acao, children }: SecaoProps) {
  return (
    <View style={estilos.secao}>
      <View style={estilos.topo}>
        <Texto estilo="secao" accessibilityRole="header" style={estilos.titulo}>
          {titulo}
        </Texto>
        {acao}
      </View>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { marginTop: ESPACO.p20 },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: ESPACO.p20,
  },
  titulo: { flex: 1 },
});
