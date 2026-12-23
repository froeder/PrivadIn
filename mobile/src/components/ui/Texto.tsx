import React from "react";
import { Text, type TextProps } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESCALA_MAXIMA, FONTE, TIPOS, type EstiloTexto } from "../../theme";

export interface TextoProps extends TextProps {
  estilo?: EstiloTexto;
  cor?: string;
  /** Barlow 700, para os estilos de leitura */
  forte?: boolean;
  /** Algarismos de mesma largura: valores, posições e tempo */
  tabular?: boolean;
}

export default function Texto({
  estilo = "texto",
  cor,
  forte,
  tabular,
  style,
  ...resto
}: TextoProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={ESCALA_MAXIMA[estilo]}
      {...resto}
      style={[
        TIPOS[estilo],
        { color: cor ?? colors.tinta },
        forte && { fontFamily: FONTE.barlow700 },
        tabular && { fontVariant: ["tabular-nums"] },
        style,
      ]}
    />
  );
}
