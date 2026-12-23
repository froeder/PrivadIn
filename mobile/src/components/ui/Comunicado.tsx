import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, RAIO } from "../../theme";
import Texto from "./Texto";

interface ComunicadoProps {
  titulo: string;
  children: string;
}

/** Papel na parede: aviso da diretoria ou mudança de regra. */
export default function Comunicado({ titulo, children }: ComunicadoProps) {
  const { colors } = useTheme();
  return (
    <View style={[estilos.papel, { backgroundColor: colors.bancada }]}>
      <Texto>
        <Texto forte>{titulo}: </Texto>
        {children}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  papel: {
    marginHorizontal: ESPACO.p20,
    marginBottom: ESPACO.p12,
    paddingHorizontal: 14,
    paddingVertical: ESPACO.p12,
    borderRadius: RAIO.papel,
  },
});
