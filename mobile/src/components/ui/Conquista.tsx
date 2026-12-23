import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import Plaquinha from "./Plaquinha";
import Texto from "./Texto";

interface ConquistaProps {
  titulo: string;
  /** O que foi feito ou, se ainda falta, como conseguir */
  texto: string;
  feita: boolean;
  /** Só para quem está no meio do caminho */
  caminho?: { texto: string; porcentagem: number };
}

export default function Conquista({ titulo, texto, feita, caminho }: ConquistaProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={[
        `${titulo}, ${feita ? "conquistada" : "falta conquistar"}`,
        texto,
        caminho?.texto,
      ]
        .filter(Boolean)
        .join(". ")}
      style={[estilos.linha, { borderBottomColor: colors.rejunte }]}
    >
      <View style={estilos.placa}>
        <Plaquinha vazia={!feita} />
      </View>
      <View style={estilos.meio}>
        <Texto estilo="nome">{titulo}</Texto>
        <Texto cor={colors.tinta2}>{texto}</Texto>
        {caminho ? (
          <View style={estilos.caminho}>
            <View style={[estilos.trilha, { backgroundColor: colors.bancada }]}>
              <View style={{ width: `${caminho.porcentagem}%`, backgroundColor: colors.tinta }} />
            </View>
            <Texto estilo="apoio" tabular>
              {caminho.texto}
            </Texto>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    gap: ESPACO.p12,
    paddingHorizontal: ESPACO.p20,
    paddingVertical: ESPACO.p12,
    borderBottomWidth: LINHA,
  },
  // Centraliza com a primeira linha do texto
  placa: { marginTop: -1 },
  meio: { flex: 1 },
  caminho: { flexDirection: "row", alignItems: "center", gap: ESPACO.p12, marginTop: ESPACO.p4 },
  trilha: { flex: 1, flexDirection: "row", height: 8 },
});
