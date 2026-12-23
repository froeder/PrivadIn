import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import { formatPoopcoins } from "../../services/poopcoinService";
import { Botao, Texto } from "../ui";
import Moeda from "./Moeda";

interface SaldoProps {
  saldo: number;
  /** Bônus de convite: gasta, mas não transfere */
  soParaGastar: number;
  copiado: boolean;
  onEnviar: () => void;
  onCopiarId: () => void;
}

export default function Saldo({
  saldo,
  soParaGastar,
  copiado,
  onEnviar,
  onCopiarId,
}: SaldoProps) {
  const { colors } = useTheme();
  const numero = formatPoopcoins(saldo);
  const unidade = saldo === 1 ? "poopcoin" : "poopcoins";
  const apoio =
    soParaGastar > 0
      ? `${unidade}, ${formatPoopcoins(soParaGastar)} só para Cuiter e Loja`
      : unidade;

  return (
    <View style={{ backgroundColor: colors.caramelo }}>
      <View style={estilos.bloco}>
        <View
          accessible
          accessibilityLabel={`Seu saldo: ${numero} ${apoio}`}
          style={estilos.linha}
        >
          <Moeda tamanho={64} />
          <View style={estilos.valor}>
            <Texto
              estilo={numero.length > 7 ? "numero" : "placar"}
              tabular
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {numero}
            </Texto>
            <Texto>{apoio}</Texto>
          </View>
        </View>
        <View style={estilos.acoes}>
          <Botao onPress={onEnviar} rotulo="Enviar poopcoins" style={estilos.acao}>
            Enviar
          </Botao>
          <Botao tipo="contorno" onPress={onCopiarId} style={estilos.acao}>
            {copiado ? "ID copiado" : "Copiar meu ID"}
          </Botao>
        </View>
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
    paddingTop: ESPACO.p8,
    paddingBottom: ESPACO.p20,
  },
  linha: { flexDirection: "row", alignItems: "center", gap: 14 },
  valor: { flex: 1 },
  acoes: { flexDirection: "row", gap: ESPACO.p12, marginTop: ESPACO.p16 },
  acao: { flex: 1, paddingHorizontal: ESPACO.p8 },
});
