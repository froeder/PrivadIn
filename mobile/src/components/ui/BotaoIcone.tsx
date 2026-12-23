import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { TOQUE_MINIMO } from "../../theme";

interface BotaoIconeProps {
  /** Ícone já com cor e tamanho; aqui só entram a área de toque e o nome */
  children: React.ReactNode;
  rotulo: string;
  onPress: () => void;
  desabilitado?: boolean;
  /** Bolinha de novidade */
  marcado?: boolean;
}

export default function BotaoIcone({
  children,
  rotulo,
  onPress,
  desabilitado,
  marcado,
}: BotaoIconeProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: Boolean(desabilitado) }}
      style={({ pressed }) => [
        estilos.area,
        desabilitado && { opacity: 0.4 },
        pressed && { transform: [{ translateY: 1 }], opacity: 0.7 },
      ]}
    >
      {children}
      {marcado ? (
        <View
          style={[estilos.marca, { backgroundColor: colors.ocupado, borderColor: colors.louca }]}
        />
      ) : null}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  area: {
    width: TOQUE_MINIMO,
    height: TOQUE_MINIMO,
    alignItems: "center",
    justifyContent: "center",
  },
  marca: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
});
