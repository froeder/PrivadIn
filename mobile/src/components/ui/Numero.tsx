import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import Texto from "./Texto";

interface NumeroProps {
  valor: string;
  texto: string;
  /** Sobre a parede, texto secundário não tem contraste */
  naParede?: boolean;
}

/** Número grande com o que ele conta embaixo. Divide a linha em partes iguais. */
export default function Numero({ valor, texto, naParede }: NumeroProps) {
  const { colors } = useTheme();
  return (
    <View accessible style={estilos.numero}>
      <Texto estilo="titulo" tabular numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Texto>
      <Texto cor={naParede ? colors.tinta : colors.tinta2}>{texto}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({ numero: { flex: 1 } });
