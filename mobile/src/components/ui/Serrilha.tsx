import React from "react";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";

const ALTURA = 10;
const DENTE = 15.5;

function desenho(largura: number, comeco: boolean): string {
  const dentes = Math.max(1, Math.round(largura / DENTE));
  const passo = largura / dentes;
  const base = comeco ? ALTURA : 0;
  const ponta = ALTURA - base;
  let d = `M0 ${base}H${largura}`;
  for (let i = 1; i <= dentes; i++) {
    d += `L${largura - i * passo + passo / 2} ${ponta}L${largura - i * passo} ${base}`;
  }
  return `${d}z`;
}

interface SerrilhaProps {
  largura: number;
  /** No começo do papel, com os dentes para cima */
  comeco?: boolean;
}

/** Borda cortada de um papel. */
export default function Serrilha({ largura, comeco = false }: SerrilhaProps) {
  const { colors } = useTheme();
  return (
    <Svg width={largura} height={ALTURA} viewBox={`0 0 ${largura} ${ALTURA}`}>
      <Path d={desenho(largura, comeco)} fill={colors.louca} />
    </Svg>
  );
}
