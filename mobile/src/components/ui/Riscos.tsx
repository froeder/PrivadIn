import React, { useMemo } from "react";
import { Animated } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../../hooks/useTheme";

const PathAnimado = Animated.createAnimatedComponent(Path);

const MAXIMO = 50;
/** Maior que qualquer risco, para o traço começar inteiro escondido */
const COMPRIMENTO = 80;

/** Irregularidade fixa por posição: o mesmo risco nunca treme entre uma abertura e outra. */
function tremor(posicao: number, ponta: number): number {
  const x = Math.sin(posicao * 12.9898 + ponta * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 3.2 - 1.6;
}

interface Desenho {
  tracos: string[];
  largura: number;
  altura: number;
  espessura: number;
}

function desenhar(dias: number, alturaCheia: number): Desenho {
  const total = Math.min(dias, MAXIMO);
  const escala = dias <= 15 ? 1 : 0.68;
  const porFileira = dias <= 15 ? 15 : 25;
  const altura = alturaCheia * escala;
  const tracos: string[] = [];
  let direita = 0;

  for (let i = 0; i < total; i++) {
    const fileira = Math.floor(i / porFileira);
    const naFileira = i % porFileira;
    const grupo = Math.floor(naFileira / 5);
    const noGrupo = naFileira % 5;
    const x0 = (9 + grupo * 56) * escala;
    const y0 = fileira * (altura + 5);
    const [a, b, c, d] = [0, 1, 2, 3].map((p) => tremor(i + 1, p) * escala);

    if (noGrupo < 4) {
      const x = x0 + noGrupo * 10 * escala;
      tracos.push(`M${x + a} ${y0 + 5 * escala + b}L${x + c} ${y0 + altura - 5 * escala + d}`);
      direita = Math.max(direita, x);
    } else {
      const fim = x0 + 40 * escala;
      tracos.push(
        `M${x0 - 6 * escala} ${y0 + altura - 11 * escala + a}L${fim} ${y0 + 10 * escala + b}`
      );
      direita = Math.max(direita, fim);
    }
  }

  const fileiras = Math.max(1, Math.ceil(total / porFileira));
  return {
    tracos,
    largura: direita + 5,
    altura: fileiras * altura + (fileiras - 1) * 5,
    espessura: dias <= 15 ? 4.5 : 3.4,
  };
}

interface RiscosProps {
  dias: number;
  altura?: number;
  /** Amplia o desenho inteiro até encostar em um dos lados */
  caber?: { largura: number; altura: number };
  /** O risco de hoje, em vermelho, traçado de 0 a 1 */
  tracarUltimo?: Animated.Value;
}

/** Um risco por dia seguido, em grupos de cinco, como em porta de banheiro. */
export default function Riscos({ dias, altura = 40, caber, tracarUltimo }: RiscosProps) {
  const { colors } = useTheme();
  const desenho = useMemo(() => desenhar(dias, altura), [dias, altura]);
  if (dias <= 0) return null;

  const ultimo = desenho.tracos.length - 1;
  const fator = caber
    ? Math.min(caber.largura / desenho.largura, caber.altura / desenho.altura)
    : 1;
  return (
    <Svg
      width={desenho.largura * fator}
      height={desenho.altura * fator}
      viewBox={`0 0 ${desenho.largura} ${desenho.altura}`}
    >
      {desenho.tracos.map((d, i) => {
        const traco = {
          d,
          fill: "none",
          strokeWidth: desenho.espessura,
          strokeLinecap: "round" as const,
        };
        return tracarUltimo && i === ultimo ? (
          <PathAnimado
            key={i}
            {...traco}
            stroke={colors.ocupado}
            strokeDasharray={[COMPRIMENTO, COMPRIMENTO]}
            strokeDashoffset={tracarUltimo.interpolate({
              inputRange: [0, 1],
              outputRange: [COMPRIMENTO, 0],
            })}
          />
        ) : (
          <Path key={i} {...traco} stroke={colors.tinta} />
        );
      })}
    </Svg>
  );
}
