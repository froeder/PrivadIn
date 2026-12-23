import React from "react";
import { StyleSheet, View } from "react-native";
import { ESPACO } from "../../theme";
import Texto from "./Texto";

interface VazioProps {
  titulo: string;
  texto?: string;
  /** As ações que tiram a tela do vazio */
  children?: React.ReactNode;
}

export default function Vazio({ titulo, texto, children }: VazioProps) {
  return (
    <View style={estilos.bloco}>
      <Texto estilo="secao" accessibilityRole="header">
        {titulo}
      </Texto>
      {texto ? <Texto>{texto}</Texto> : null}
      {children ? <View style={estilos.acoes}>{children}</View> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { padding: ESPACO.p20, gap: ESPACO.p4 },
  acoes: { marginTop: ESPACO.p16, gap: ESPACO.p12 },
});
