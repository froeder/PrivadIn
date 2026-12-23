import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA, RAIO } from "../../theme";
import Texto from "./Texto";

interface FerrolhoProps {
  titulo: string;
  apoio?: string;
  ligado: boolean;
  onTrocar: (ligado: boolean) => void;
  desabilitado?: boolean;
}

/** Liga e desliga em uma linha da lista: o ferrolho corre para a direita e tranca. */
export default function Ferrolho({
  titulo,
  apoio,
  ligado,
  onTrocar,
  desabilitado,
}: FerrolhoProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => onTrocar(!ligado)}
      disabled={desabilitado}
      accessibilityRole="switch"
      accessibilityLabel={apoio ? `${titulo}. ${apoio}` : titulo}
      accessibilityState={{ checked: ligado, disabled: Boolean(desabilitado) }}
      style={({ pressed }) => [
        estilos.linha,
        { borderBottomColor: colors.rejunte },
        pressed && { backgroundColor: colors.bancada },
      ]}
    >
      <View style={estilos.meio}>
        <Texto estilo="nome">{titulo}</Texto>
        {apoio ? (
          <Texto estilo="apoio" cor={colors.tinta2}>
            {apoio}
          </Texto>
        ) : null}
      </View>
      <View
        style={[
          estilos.trilho,
          {
            borderColor: ligado ? colors.livre : colors.tinta2,
            backgroundColor: ligado ? colors.livre : "transparent",
            alignItems: ligado ? "flex-end" : "flex-start",
          },
          desabilitado && { opacity: 0.4 },
        ]}
      >
        <View
          style={[estilos.pino, { backgroundColor: ligado ? colors.louca : colors.tinta2 }]}
        />
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p16,
    minHeight: 62,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p8,
    borderBottomWidth: LINHA,
  },
  meio: { flex: 1 },
  trilho: {
    width: 54,
    height: 30,
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 2,
    borderRadius: RAIO.placa,
  },
  pino: { width: 24, height: 20, borderRadius: RAIO.placa - 4 },
});
