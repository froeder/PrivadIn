import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import type { PoopLog } from "../../types";
import { getHourlyDistribution } from "../../utils/analytics";
import { formatarSessoes } from "../../utils/format";
import { Barras, Botao, Texto } from "../ui";

function asHoras(hora: number): string {
  if (hora === 0) return "à meia-noite";
  return hora === 1 ? "à 1h" : `às ${hora}h`;
}

interface HorasProps {
  logs: PoopLog[];
  onRegistrar: () => void;
}

/** Sessões por hora do dia, na parede. Só aparece o intervalo que tem sessões. */
export default function Horas({ logs, onRegistrar }: HorasProps) {
  const { colors } = useTheme();
  const [escolhida, setEscolhida] = useState<string | null>(null);

  const { barras, picos, maior } = useMemo(() => {
    const { buckets, peakCount } = getHourlyDistribution(logs);
    const cheias = buckets.filter(({ count }) => count > 0).map(({ hour }) => hour);
    return {
      maior: peakCount,
      picos: buckets.filter(({ count }) => count > 0 && count === peakCount).map(({ hour }) => hour),
      barras: buckets.slice(cheias[0] ?? 0, (cheias[cheias.length - 1] ?? -1) + 1).map(
        ({ hour, count }) => ({
          chave: String(hour),
          valor: count,
          nome: String(hour),
          rotulo: `${asHoras(hour)}, ${formatarSessoes(count)}`,
        })
      ),
    };
  }, [logs]);

  const atual = barras.find(({ chave }) => chave === escolhida);

  const leitura = (): [titulo: string, texto: string] => {
    if (barras.length === 0) {
      return ["Seu dia está em branco", "Cada registro no trono vira uma barra na hora em que foi feito."];
    }
    if (atual) {
      const quando = asHoras(Number(atual.chave));
      return [
        quando.charAt(0).toUpperCase() + quando.slice(1),
        `${atual.valor} de ${formatarSessoes(logs.length)}.`,
      ];
    }
    if (picos.length > 2) {
      return ["Sem horário preferido", `Nenhuma hora passou de ${formatarSessoes(maior)}.`];
    }
    if (picos.length === 2) {
      return [
        `Seus picos são ${picos[0]}h e ${picos[1]}h`,
        `${formatarSessoes(maior)} em cada um desses horários.`,
      ];
    }
    return [
      `Seu pico é ${asHoras(picos[0])}`,
      logs.length === 1
        ? "Foi nesse horário a sua única sessão."
        : `${maior} das suas ${formatarSessoes(logs.length)} ${maior === 1 ? "foi" : "foram"} nesse horário.`,
    ];
  };

  const [titulo, texto] = leitura();

  return (
    <View style={{ backgroundColor: colors.lilas }}>
      <View style={estilos.bloco}>
        <View accessible accessibilityRole="header" accessibilityLiveRegion="polite">
          <Texto estilo="titulo">{titulo}</Texto>
          <Texto>{texto}</Texto>
        </View>
        {barras.length > 0 ? (
          <Barras
            naParede
            barras={barras}
            marcadas={atual ? [atual.chave] : picos.length > 2 ? [] : picos.map(String)}
            onEscolher={(chave) => setEscolhida(chave === escolhida ? null : chave)}
          />
        ) : (
          <Botao onPress={onRegistrar} style={estilos.acao}>
            Ir ao Trono
          </Botao>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p20,
    paddingTop: ESPACO.p16,
    paddingBottom: ESPACO.p16,
  },
  acao: { marginTop: ESPACO.p16 },
});
