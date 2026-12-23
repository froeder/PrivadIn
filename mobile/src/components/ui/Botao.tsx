import React from "react";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { RAIO, TOQUE_MINIMO } from "../../theme";
import Texto from "./Texto";

interface BotaoProps {
  /** Quando desabilitado, o texto diz o motivo: "Aguarde 08:42" */
  children: string;
  onPress: () => void;
  tipo?: "principal" | "contorno" | "texto" | "perigo";
  desabilitado?: boolean;
  ocupado?: boolean;
  alto?: boolean;
  rotulo?: string;
  style?: StyleProp<ViewStyle>;
}

export default function Botao({
  children,
  onPress,
  tipo = "principal",
  desabilitado,
  ocupado,
  alto,
  rotulo,
  style,
}: BotaoProps) {
  const { colors } = useTheme();
  const preenchido = tipo === "principal";
  const corTexto = desabilitado
    ? colors.tinta2
    : preenchido
      ? colors.louca
      : tipo === "perigo"
        ? colors.ocupado
        : colors.tinta;

  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado || ocupado}
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? children}
      accessibilityState={{ disabled: Boolean(desabilitado), busy: Boolean(ocupado) }}
      hitSlop={tipo === "texto" ? 6 : undefined}
      style={({ pressed }) => [
        tipo === "texto" ? estilos.texto : estilos.placa,
        alto && estilos.alto,
        preenchido && {
          backgroundColor: desabilitado
            ? colors.bancada
            : pressed || ocupado
              ? colors.tintaToque
              : colors.tinta,
        },
        !preenchido && tipo !== "texto" && { borderWidth: 2, borderColor: corTexto },
        pressed && { transform: [{ translateY: 1 }] },
        style,
      ]}
    >
      {({ pressed }) => (
        <Texto
          estilo={tipo === "texto" ? "texto" : "nome"}
          forte={tipo === "texto"}
          cor={corTexto}
          tabular
          style={[
            estilos.rotulo,
            tipo === "texto" && !pressed && estilos.sublinhado,
          ]}
        >
          {children}
        </Texto>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  placa: {
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RAIO.placa,
    alignItems: "center",
    justifyContent: "center",
  },
  alto: { minHeight: 58 },
  texto: { minHeight: TOQUE_MINIMO, justifyContent: "center" },
  rotulo: { textAlign: "center" },
  sublinhado: { textDecorationLine: "underline" },
});
