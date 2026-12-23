import React from "react";
import Svg, { Circle, Rect } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";
import { TRINCO } from "../../theme";

const LARGURA = 40;
const ALTURA = 26;
const FURO = 7;

/** Plaquinha de latão parafusada. Sem a conquista, só a marca e os furos na parede. */
export default function Plaquinha({ vazia }: { vazia?: boolean }) {
  const { colors } = useTheme();
  return (
    <Svg width={LARGURA} height={ALTURA} viewBox={`0 0 ${LARGURA} ${ALTURA}`}>
      {vazia ? null : <Rect width={LARGURA} height={ALTURA} rx={2} fill={colors.latao} />}
      {[FURO, LARGURA - FURO].map((x) => (
        <Circle
          key={x}
          cx={x}
          cy={ALTURA / 2}
          r={vazia ? 2 : 2.6}
          fill={vazia ? colors.tinta2 : TRINCO.pino}
        />
      ))}
      {vazia ? (
        <Rect
          x={0.75}
          y={0.75}
          width={LARGURA - 1.5}
          height={ALTURA - 1.5}
          rx={2}
          fill="none"
          stroke={colors.rejunte}
          strokeWidth={1.5}
        />
      ) : null}
    </Svg>
  );
}
