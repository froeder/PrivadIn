import React from "react";
import Svg, { Line } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";
import { LINHA } from "../../theme";

interface PicoteProps {
  cor?: string;
  espessura?: number;
}

/** Linha de destacar. Em SVG porque o iOS ignora a borda tracejada quando só um lado tem cor. */
export default function Picote({ cor, espessura = LINHA }: PicoteProps) {
  const { colors } = useTheme();
  return (
    <Svg width="100%" height={espessura}>
      <Line
        x1="0"
        y1={espessura / 2}
        x2="100%"
        y2={espessura / 2}
        stroke={cor ?? colors.rejunte}
        strokeWidth={espessura}
        strokeDasharray="6 5"
      />
    </Svg>
  );
}
