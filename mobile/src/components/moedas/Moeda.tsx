import React from "react";
import Svg, { Circle, Path } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";
import { LUZ_ACESA } from "../../theme";

/** A moeda não escurece com o tema: é o mesmo objeto. */
export default function Moeda({ tamanho = 20 }: { tamanho?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={12} fill={LUZ_ACESA.tinta} />
      <Circle cx={12} cy={12} r={10.7} fill={colors.latao} />
      <Path
        fill={LUZ_ACESA.tinta}
        fillRule="evenodd"
        d="M8.8 6.3h4.2a3.9 3.9 0 0 1 0 7.8h-1.5v3.6H8.8zm2.7 2.5v2.8h1.3a1.4 1.4 0 0 0 0-2.8z"
      />
    </Svg>
  );
}
