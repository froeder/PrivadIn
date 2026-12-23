import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import Botao from "./Botao";
import Texto from "./Texto";

interface AvisoProps {
  children: string;
  /** "falha" diz o que não funcionou; "feito" confirma um resultado */
  tipo?: "falha" | "feito";
  acao?: string;
  onAcao?: () => void;
}

export default function Aviso({
  children,
  tipo = "falha",
  acao = "Tentar de novo",
  onAcao,
}: AvisoProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        estilos.faixa,
        {
          backgroundColor: colors.bancada,
          borderLeftColor: tipo === "falha" ? colors.ocupado : colors.livre,
        },
      ]}
    >
      <Texto style={estilos.texto}>{children}</Texto>
      {onAcao ? (
        <Botao tipo="texto" onPress={onAcao}>
          {acao}
        </Botao>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  faixa: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p12,
    minHeight: 48,
    marginHorizontal: ESPACO.p20,
    marginVertical: ESPACO.p12,
    paddingHorizontal: 14,
    paddingVertical: ESPACO.p8,
    borderLeftWidth: 5,
  },
  texto: { flex: 1 },
});
