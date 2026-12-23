import React from "react";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";

const ALTURA = 10;
const DENTE = 15.5;

function desenho(largura: number): string {
  const dentes = Math.max(1, Math.round(largura / DENTE));
  const passo = largura / dentes;
  let d = `M0 0H${largura}`;
  for (let i = 1; i <= dentes; i++) {
    d += `L${largura - i * passo + passo / 2} ${ALTURA}L${largura - i * passo} 0`;
  }
  return `${d}z`;
}

/** Borda cortada no fim de um papel. */
export default function Serrilha({ largura }: { largura: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={largura} height={ALTURA} viewBox={`0 0 ${largura} ${ALTURA}`}>
      <Path d={desenho(largura)} fill={colors.louca} />
    </Svg>
  );
}
