import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import Texto from "./Texto";

/** Número grande com o que ele conta embaixo. Divide a linha em partes iguais. */
export default function Numero({ valor, texto }: { valor: string; texto: string }) {
  const { colors } = useTheme();
  return (
    <View accessible style={estilos.numero}>
      <Texto estilo="titulo" tabular numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Texto>
      <Texto cor={colors.tinta2}>{texto}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({ numero: { flex: 1 } });
