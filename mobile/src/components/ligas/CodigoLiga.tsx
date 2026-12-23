import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import type { RankingGroup } from "../../types";
import { Botao, Texto } from "../ui";

interface CodigoLigaProps {
  liga: RankingGroup;
  copiado: boolean;
  onCopiar: () => void;
  onCompartilhar: () => void;
}

/** Código grande, para ditar em voz alta, e as duas formas de mandar. */
export default function CodigoLiga({ liga, copiado, onCopiar, onCompartilhar }: CodigoLigaProps) {
  const { colors } = useTheme();
  return (
    <>
      <Texto>
        Quem tiver este código entra na liga “{liga.name}” pela tela Minhas ligas.
      </Texto>
      <View style={[estilos.codigo, { backgroundColor: colors.azulPiscina }]}>
        <Texto
          estilo="numero"
          selectable
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={`Código ${liga.id.split("").join(" ")}`}
        >
          {liga.id}
        </Texto>
      </View>
      <Botao onPress={onCompartilhar}>Enviar convite</Botao>
      <Botao tipo="contorno" onPress={onCopiar}>
        {copiado ? "Código copiado" : "Copiar código"}
      </Botao>
    </>
  );
}

const estilos = StyleSheet.create({
  codigo: { alignItems: "center", paddingVertical: ESPACO.p16, paddingHorizontal: ESPACO.p12 },
});
